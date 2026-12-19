-- Unfold · Fondamenta: profili, ruoli, studi dei planner e funzioni di autorizzazione.
-- Regole (CLAUDE.md §5): RLS su ogni tabella; gli sposi vedono solo i loro inviti, un planner solo
-- quelli del suo studio; l'admin lavora solo con 2FA (aal2) e non vede le risposte degli ospiti.

create extension if not exists citext with schema extensions;

-- Schema per le funzioni di supporto: non esposto dall'API REST.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Tipi
-- ---------------------------------------------------------------------------
create type public.profile_role as enum ('couple', 'planner', 'collaborator', 'admin');
create type public.studio_status as enum ('pending', 'partner', 'suspended');
create type public.studio_member_role as enum ('owner', 'editor', 'viewer');

-- ---------------------------------------------------------------------------
-- updated_at automatico
-- ---------------------------------------------------------------------------
create function private.touch_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: uno per utente di auth.users, creato in automatico al primo accesso.
-- Il ruolo si cambia solo lato server (service_role) o da SQL: mai dal client.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.profile_role not null default 'couple',
  display_name text check (char_length(display_name) <= 120),
  locale text not null default 'it' check (locale in ('it', 'en', 'es', 'fr', 'de', 'pt', 'nl', 'ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_touch before update on public.profiles
for each row execute function private.touch_updated_at();

create function private.handle_new_user() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Funzioni di autorizzazione (security definer: leggono le tabelle senza passare dalla RLS,
-- così le policy non si richiamano a vicenda).
-- ---------------------------------------------------------------------------

-- Admin solo con sessione a due fattori (aal2): un admin con la sola email non vede nulla.
create function private.is_admin() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
     and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

-- ---------------------------------------------------------------------------
-- studios e studio_members (Unfold Pro)
-- ---------------------------------------------------------------------------
create table public.studios (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  contact_email extensions.citext not null check (char_length(contact_email) <= 254),
  zone text check (char_length(zone) <= 120),
  weddings_per_year text check (weddings_per_year in ('1-10', '11-30', '30+')),
  logo_path text check (char_length(logo_path) <= 300),
  signature text check (char_length(signature) <= 120),
  -- Campi gestiti solo dall'admin
  status public.studio_status not null default 'pending',
  partner_credits integer not null default 0 check (partner_credits >= 0),
  partner_code text unique check (partner_code ~ '^[A-Z0-9]{4,20}$'),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger studios_touch before update on public.studios
for each row execute function private.touch_updated_at();

create table public.studio_members (
  studio_id uuid not null references public.studios (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.studio_member_role not null,
  created_at timestamptz not null default now(),
  primary key (studio_id, user_id)
);

create index studio_members_user_idx on public.studio_members (user_id);

-- Ruolo dell'utente corrente nello studio (null se non è membro).
create function private.studio_role(p_studio uuid) returns public.studio_member_role
language sql
stable
security definer
set search_path = ''
as $$
  select m.role from public.studio_members m where m.studio_id = p_studio and m.user_id = auth.uid();
$$;

create function private.is_studio_member(p_studio uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.studio_role(p_studio) is not null;
$$;

create function private.can_edit_studio_work(p_studio uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.studio_role(p_studio) in ('owner', 'editor');
$$;

-- Chi crea lo studio ne diventa owner, e il suo profilo passa a planner.
create function private.handle_new_studio() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.studio_members (studio_id, user_id, role) values (new.id, new.created_by, 'owner');
    update public.profiles set role = 'planner' where id = new.created_by and role = 'couple';
  end if;
  return new;
end;
$$;

create trigger on_studio_created after insert on public.studios
for each row execute function private.handle_new_studio();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.studios enable row level security;
alter table public.studio_members enable row level security;

-- Privilegi: per default nessuno, poi solo le colonne necessarie.
revoke all on public.profiles, public.studios, public.studio_members from anon, authenticated;

-- profiles
grant select on public.profiles to authenticated;
grant update (display_name, locale) on public.profiles to authenticated;

create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- studios: il planner crea lo studio (resta pending) e modifica solo i dati di profilo.
grant select on public.studios to authenticated;
grant insert (name, contact_email, zone, weddings_per_year, logo_path, signature) on public.studios to authenticated;
grant update (name, contact_email, zone, weddings_per_year, logo_path, signature) on public.studios to authenticated;
grant update (status, partner_credits, partner_code) on public.studios to authenticated; -- solo admin, vedi policy

create policy studios_select on public.studios for select to authenticated
  using ((select private.is_studio_member(id)) or (select private.is_admin()));

create policy studios_insert on public.studios for insert to authenticated
  with check (created_by = (select auth.uid()) and status = 'pending' and partner_credits = 0 and partner_code is null);

create policy studios_update_owner on public.studios for update to authenticated
  using ((select private.studio_role(id)) = 'owner' or (select private.is_admin()))
  with check ((select private.studio_role(id)) = 'owner' or (select private.is_admin()));

-- I campi da partner (stato, crediti, codice) li cambia solo l'admin.
create function private.guard_studio_admin_fields() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.status, new.partner_credits, new.partner_code) is distinct from (old.status, old.partner_credits, old.partner_code)
     and current_user = 'authenticated' and not private.is_admin() then
    raise exception 'Solo l''admin può cambiare stato, crediti e codice partner dello studio'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger studios_guard_admin_fields before update on public.studios
for each row execute function private.guard_studio_admin_fields();

-- studio_members: tutti i membri vedono il team; solo l'owner lo gestisce.
grant select, insert, update, delete on public.studio_members to authenticated;

create policy studio_members_select on public.studio_members for select to authenticated
  using ((select private.is_studio_member(studio_id)) or (select private.is_admin()));

create policy studio_members_insert on public.studio_members for insert to authenticated
  with check ((select private.studio_role(studio_id)) = 'owner' and role <> 'owner');

create policy studio_members_update on public.studio_members for update to authenticated
  using ((select private.studio_role(studio_id)) = 'owner' and user_id <> (select auth.uid()))
  with check ((select private.studio_role(studio_id)) = 'owner' and role <> 'owner');

create policy studio_members_delete on public.studio_members for delete to authenticated
  using ((select private.studio_role(studio_id)) = 'owner' and user_id <> (select auth.uid()));

grant execute on all functions in schema private to authenticated, service_role;
