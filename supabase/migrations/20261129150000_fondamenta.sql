-- Fase 1 · Fondamenta: profili e ruoli, modello dati iniziale, RLS su ogni tabella.
--
-- Regole generali
-- * Ogni tabella ha RLS attiva. Nessun accesso è concesso "per default": i permessi
--   (GRANT) sono dati tabella per tabella, colonna per colonna dove serve.
-- * Lo staff (admin e collaboratori) vede i dati degli altri solo con una sessione
--   verificata in due passaggi (aal2). Il controllo sta qui nel database, non solo nell'app.
-- * Le operazioni delicate (cambio di ruolo, pubblicazione, uso dei codici regalo)
--   passano da funzioni dedicate e lasciano traccia nel registro (audit_log).

-- ---------------------------------------------------------------------------
-- Tipi
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('customer', 'collaborator', 'admin');
create type public.product_kind as enum ('invitation', 'save_the_date', 'save_the_date_popup', 'proposal');
create type public.invitation_tier as enum ('essential', 'complete');
create type public.invitation_status as enum ('draft', 'published', 'archived');
create type public.application_status as enum ('new', 'approved', 'rejected');
create type public.review_status as enum ('pending', 'approved', 'hidden');
create type public.review_kind as enum ('text', 'video');

-- Le lingue per cui il sito e gli inviti sono predisposti.
create domain public.locale_code as text
  check (value in ('it', 'en', 'es', 'fr', 'de', 'pt', 'nl', 'ar'));

-- ---------------------------------------------------------------------------
-- Schema privato: funzioni di supporto alle policy, non esposte dall'API.
-- ---------------------------------------------------------------------------
create schema private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profili
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role public.user_role not null default 'customer',
  display_name text check (char_length(display_name) <= 120),
  locale public.locale_code not null default 'it',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- Ruolo dell'utente collegato. security definer: legge profiles senza passare dalle sue policy.
create function private.current_user_role() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p where p.id = (select auth.uid());
$$;

-- La sessione è stata verificata con il secondo fattore?
create function private.has_aal2() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2';
$$;

create function private.is_staff() returns boolean
language sql stable set search_path = '' as $$
  select private.has_aal2()
     and coalesce(private.current_user_role() in ('admin', 'collaborator'), false);
$$;

create function private.is_admin() returns boolean
language sql stable set search_path = '' as $$
  select private.has_aal2()
     and coalesce(private.current_user_role() = 'admin', false);
$$;

revoke all on all functions in schema private from public;
grant execute on function private.current_user_role(), private.has_aal2(),
  private.is_staff(), private.is_admin() to anon, authenticated, service_role;

-- Un profilo per ogni nuovo utente, sempre come cliente.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, coalesce(new.email, ''));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- L'email del profilo segue quella dell'account.
create function private.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function private.handle_user_email_change();

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- Il cliente può cambiare solo nome e lingua. Il ruolo cambia con admin_set_role().
grant update (display_name, locale) on public.profiles to authenticated;

create policy "profili: ognuno vede il proprio, lo staff verificato vede tutti"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_staff()));
create policy "profili: ognuno modifica il proprio"
  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Registro delle azioni (append-only)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(action) between 3 and 80),
  target_table text,
  target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_log_created_at on public.audit_log (created_at desc);

create function private.audit_log_is_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'audit_log è in sola aggiunta' using errcode = '42501';
end;
$$;
create trigger audit_log_no_update before update or delete on public.audit_log
  for each row execute function private.audit_log_is_append_only();

create function private.audit(p_action text, p_table text, p_target text, p_details jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
  values ((select auth.uid()), p_action, p_table, p_target, coalesce(p_details, '{}'));
$$;
revoke all on function private.audit(text, text, text, jsonb) from public, anon, authenticated;

alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
create policy "registro: lo leggono solo gli admin verificati"
  on public.audit_log for select to authenticated
  using ((select private.is_admin()));

-- Cambio di ruolo: solo un admin verificato, mai su se stesso, sempre nel registro.
create function public.admin_set_role(p_user_id uuid, p_role public.user_role) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.user_role;
begin
  if not private.is_admin() then
    raise exception 'Solo un admin con verifica in due passaggi può cambiare i ruoli' using errcode = '42501';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'Non potete cambiare il vostro ruolo' using errcode = '42501';
  end if;
  select role into v_old from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'Utente non trovato' using errcode = 'P0002';
  end if;
  update public.profiles set role = p_role where id = p_user_id;
  perform private.audit('profile.role_changed', 'profiles', p_user_id::text,
    jsonb_build_object('from', v_old, 'to', p_role));
end;
$$;
revoke all on function public.admin_set_role(uuid, public.user_role) from public, anon;
grant execute on function public.admin_set_role(uuid, public.user_role) to authenticated;

-- ---------------------------------------------------------------------------
-- Template
-- ---------------------------------------------------------------------------
create table public.templates (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  product public.product_kind not null,
  name text not null check (char_length(name) between 2 and 80),
  schema_version integer not null default 1 check (schema_version > 0),
  is_visible boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger templates_updated_at before update on public.templates
  for each row execute function private.set_updated_at();

alter table public.templates enable row level security;
revoke all on public.templates from anon, authenticated;
grant select on public.templates to anon, authenticated;
grant insert, update, delete on public.templates to authenticated;

create policy "template: visibili a tutti, nascosti solo allo staff verificato"
  on public.templates for select to anon, authenticated
  using (is_visible or (select private.is_staff()));
create policy "template: li gestiscono gli admin verificati (inserimento)"
  on public.templates for insert to authenticated with check ((select private.is_admin()));
create policy "template: li gestiscono gli admin verificati (modifica)"
  on public.templates for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "template: li gestiscono gli admin verificati (eliminazione)"
  on public.templates for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Slug riservati
-- ---------------------------------------------------------------------------
create table public.reserved_slugs (
  slug text primary key,
  reason text,
  created_at timestamptz not null default now()
);
alter table public.reserved_slugs enable row level security;
revoke all on public.reserved_slugs from anon, authenticated;
grant select on public.reserved_slugs to anon, authenticated;
grant insert, delete on public.reserved_slugs to authenticated;
create policy "slug riservati: leggibili da tutti"
  on public.reserved_slugs for select to anon, authenticated using (true);
create policy "slug riservati: li aggiungono gli admin verificati"
  on public.reserved_slugs for insert to authenticated with check ((select private.is_admin()));
create policy "slug riservati: li tolgono gli admin verificati"
  on public.reserved_slugs for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Inviti
-- ---------------------------------------------------------------------------
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  product public.product_kind not null default 'invitation',
  tier public.invitation_tier,
  template_id text not null references public.templates (id),
  -- Lettere minuscole, cifre e trattini; da 3 a 50 caratteri; niente trattino all'inizio o alla fine.
  slug text unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$' and slug !~ '--'),
  status public.invitation_status not null default 'draft',
  event_date date,          -- il grande giorno (busta e countdown)
  event_end_date date,      -- l'ultimo giorno di festa, se dura più giorni
  content jsonb not null default '{}',
  languages public.locale_code[] not null default '{it}',
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invitations_tier_only_for_invitation
    check ((product = 'invitation') = (tier is not null)),
  constraint invitations_end_after_start
    check (event_end_date is null or (event_date is not null and event_end_date >= event_date)),
  constraint invitations_languages_count
    check (cardinality(languages) between 1 and 3),
  constraint invitations_published_has_slug
    check (status = 'draft' or slug is not null)
);
create index invitations_owner on public.invitations (owner_id);
create trigger invitations_updated_at before update on public.invitations
  for each row execute function private.set_updated_at();

-- Regole che le policy da sole non esprimono: slug riservati, campi che il cliente
-- non può toccare, limiti dopo la pubblicazione.
create function private.invitations_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.slug is not null
     and (tg_op = 'INSERT' or new.slug is distinct from old.slug)
     and exists (select 1 from public.reserved_slugs r where r.slug = new.slug) then
    raise exception 'Questo link è riservato' using errcode = '23514';
  end if;

  -- Le richieste dei clienti arrivano con il ruolo "authenticated". Le funzioni di
  -- pubblicazione (security definer) girano come proprietario e possono fare di più.
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      if new.status <> 'draft' or new.published_at is not null or new.expires_at is not null then
        raise exception 'Un invito nasce come bozza' using errcode = '42501';
      end if;
    else
      if old.status <> 'draft' and (new.tier is distinct from old.tier or new.product is distinct from old.product) then
        raise exception 'Prodotto e versione non si cambiano dopo la pubblicazione' using errcode = '42501';
      end if;
      if old.status <> 'draft' and new.template_id is distinct from old.template_id
         and now() > old.published_at + interval '7 days' then
        raise exception 'Il cambio di busta è gratuito solo nei primi 7 giorni' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger invitations_guard before insert or update on public.invitations
  for each row execute function private.invitations_guard();

alter table public.invitations enable row level security;
revoke all on public.invitations from anon, authenticated;
grant select on public.invitations to authenticated;
grant insert (product, tier, template_id, slug, event_date, event_end_date, content, languages)
  on public.invitations to authenticated;
grant update (tier, template_id, slug, event_date, event_end_date, content, languages)
  on public.invitations to authenticated;
grant delete on public.invitations to authenticated;

create policy "inviti: il cliente vede i suoi, lo staff verificato tutti"
  on public.invitations for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_staff()));
create policy "inviti: il cliente crea bozze per sé"
  on public.invitations for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "inviti: il cliente modifica i suoi"
  on public.invitations for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "inviti: il cliente elimina solo le sue bozze"
  on public.invitations for delete to authenticated
  using (owner_id = (select auth.uid()) and status = 'draft');

-- ---------------------------------------------------------------------------
-- Codici regalo
-- ---------------------------------------------------------------------------
create table public.gift_codes (
  code text primary key check (code ~ '^UNF-[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  product public.product_kind not null,
  tier public.invitation_tier,
  note text check (char_length(note) <= 200),
  expires_at timestamptz,
  used_by uuid references public.profiles (id) on delete set null,
  used_at timestamptz,
  used_for uuid references public.invitations (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint gift_codes_tier_only_for_invitation check ((product = 'invitation') = (tier is not null)),
  constraint gift_codes_used_together check ((used_by is null) = (used_at is null))
);

alter table public.gift_codes enable row level security;
revoke all on public.gift_codes from anon, authenticated;
-- I clienti non leggono i codici: li usano con la funzione di pubblicazione (fase 3).
grant select, insert on public.gift_codes to authenticated;
create policy "codici: li vede lo staff verificato"
  on public.gift_codes for select to authenticated using ((select private.is_staff()));
create policy "codici: li crea un admin verificato"
  on public.gift_codes for insert to authenticated
  with check ((select private.is_admin()) and used_by is null and used_at is null);

-- ---------------------------------------------------------------------------
-- Candidature delle coppie (MVP)
-- ---------------------------------------------------------------------------
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  names text not null check (char_length(names) between 3 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  event_date date,
  event_end_date date,
  location text check (char_length(location) <= 120),
  guests integer check (guests between 1 and 2000),
  languages public.locale_code[] not null default '{it}',
  preferred_template text references public.templates (id) on delete set null,
  message text check (char_length(message) <= 2000),
  status public.application_status not null default 'new',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.applications enable row level security;
revoke all on public.applications from anon, authenticated;
-- Le candidature arrivano dal server dopo il controllo anti-bot (Turnstile),
-- non direttamente dal browser: per questo anon e authenticated non possono inserirle.
grant select, update (status) on public.applications to authenticated;
create policy "candidature: le vede lo staff verificato"
  on public.applications for select to authenticated using ((select private.is_staff()));
create policy "candidature: le valuta lo staff verificato"
  on public.applications for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

-- ---------------------------------------------------------------------------
-- Libreria musicale (solo brani caricati dall'admin)
-- ---------------------------------------------------------------------------
create table public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  mood text not null check (char_length(mood) between 1 and 40),
  storage_path text not null,
  duration_seconds integer not null check (duration_seconds between 10 and 900),
  min_tier public.invitation_tier not null default 'complete',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.music_tracks enable row level security;
revoke all on public.music_tracks from anon, authenticated;
grant select on public.music_tracks to authenticated;
grant insert, update, delete on public.music_tracks to authenticated;
create policy "musica: i brani attivi sono visibili ai clienti"
  on public.music_tracks for select to authenticated
  using (is_active or (select private.is_staff()));
create policy "musica: la gestiscono gli admin verificati (inserimento)"
  on public.music_tracks for insert to authenticated with check ((select private.is_admin()));
create policy "musica: la gestiscono gli admin verificati (modifica)"
  on public.music_tracks for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "musica: la gestiscono gli admin verificati (eliminazione)"
  on public.music_tracks for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Recensioni
-- ---------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  invitation_id uuid references public.invitations (id) on delete set null,
  kind public.review_kind not null default 'text',
  body text check (char_length(body) <= 1500),
  video_path text,
  rating smallint check (rating between 1 and 5),
  display_name text check (char_length(display_name) <= 120),
  status public.review_status not null default 'pending',
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint reviews_has_content check (body is not null or video_path is not null)
);

alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert (invitation_id, kind, body, video_path, rating, display_name) on public.reviews to authenticated;
grant update (status) on public.reviews to authenticated;
create policy "recensioni: quelle approvate sono pubbliche"
  on public.reviews for select to anon, authenticated using (status = 'approved');
create policy "recensioni: l'autore vede le sue, lo staff verificato tutte"
  on public.reviews for select to authenticated
  using (author_id = (select auth.uid()) or (select private.is_staff()));
create policy "recensioni: il cliente scrive le sue"
  on public.reviews for insert to authenticated with check (author_id = (select auth.uid()));
create policy "recensioni: le approva lo staff verificato"
  on public.reviews for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

-- ---------------------------------------------------------------------------
-- Click su "Acquista" (lista d'attesa)
-- ---------------------------------------------------------------------------
create table public.waitlist_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  product public.product_kind not null,
  tier public.invitation_tier,
  template_id text references public.templates (id) on delete set null,
  invitation_id uuid references public.invitations (id) on delete set null,
  wants_email boolean not null default false,
  created_at timestamptz not null default now()
);
create index waitlist_events_created_at on public.waitlist_events (created_at desc);

alter table public.waitlist_events enable row level security;
revoke all on public.waitlist_events from anon, authenticated;
grant select, insert (product, tier, template_id, invitation_id, wants_email) on public.waitlist_events to authenticated;
create policy "lista d'attesa: il cliente registra i suoi click"
  on public.waitlist_events for insert to authenticated with check (user_id = (select auth.uid()));
create policy "lista d'attesa: la legge lo staff verificato"
  on public.waitlist_events for select to authenticated using ((select private.is_staff()));

-- ---------------------------------------------------------------------------
-- Accesso dello staff al backoffice: si registra dopo la verifica in due passaggi.
-- ---------------------------------------------------------------------------
create function public.log_staff_sign_in() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_staff() then
    raise exception 'Solo lo staff verificato' using errcode = '42501';
  end if;
  perform private.audit('staff.sign_in', 'profiles', (select auth.uid())::text, '{}');
end;
$$;
revoke all on function public.log_staff_sign_in() from public, anon;
grant execute on function public.log_staff_sign_in() to authenticated;
