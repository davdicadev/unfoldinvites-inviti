-- Unfold · Inviti: template, musica, inviti, accessi degli sposi (planner), commenti, approvazioni, ospiti.

create type public.product as enum ('invitation', 'save_the_date', 'save_the_date_popup');
create type public.tier as enum ('essential', 'complete');
create type public.invitation_status as enum ('draft', 'in_review', 'published', 'archived');
create type public.access_mode as enum ('review', 'edit');
create type public.comment_status as enum ('open', 'resolved');

-- ---------------------------------------------------------------------------
-- templates e music_tracks: catalogo gestito dall'admin, leggibile da tutti se pubblicato.
-- ---------------------------------------------------------------------------
create table public.templates (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'), -- es. 'madreperla'
  collection text not null check (collection ~ '^[a-z0-9-]{2,40}$'), -- madreperla | santorini | zagara
  product public.product not null,
  name text not null check (char_length(name) <= 80),
  schema_version integer not null default 1 check (schema_version > 0),
  is_published boolean not null default false,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger templates_touch before update on public.templates
for each row execute function private.touch_updated_at();

create table public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 120),
  mood text check (char_length(mood) <= 60),
  file_path text not null check (char_length(file_path) <= 300),
  duration_seconds integer check (duration_seconds > 0),
  -- Brani base disponibili anche nel livello Essential
  is_basic boolean not null default false,
  rights_verified boolean not null default false,
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Un brano non si pubblica senza diritti verificati
  check (not is_published or rights_verified)
);

create trigger music_tracks_touch before update on public.music_tracks
for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- invitations
-- ---------------------------------------------------------------------------
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null default auth.uid(),
  studio_id uuid references public.studios (id) on delete restrict,
  product public.product not null default 'invitation',
  tier public.tier not null default 'complete',
  template_id text not null references public.templates (id),
  slug text unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$'),
  status public.invitation_status not null default 'draft',
  -- PIN dell'invito: solo hash (mai in chiaro)
  pin_hash text,
  days jsonb not null default '[]'::jsonb check (jsonb_typeof(days) = 'array' and jsonb_array_length(days) <= 3),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  languages text[] not null default array['it'] check (
    cardinality(languages) between 1 and 3 and languages[1] = 'it'
    and languages <@ array['it', 'en', 'es', 'fr', 'de', 'pt', 'nl', 'ar']
  ),
  event_date date,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Un invito appartiene a una coppia oppure a uno studio
  check (owner_id is not null or studio_id is not null)
);

create index invitations_owner_idx on public.invitations (owner_id);
create index invitations_studio_idx on public.invitations (studio_id);

create trigger invitations_touch before update on public.invitations
for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- invitation_access: sposi collegati a un invito del planner.
-- Il link magico contiene un token: qui solo il suo hash, monouso e con scadenza.
-- user_id si valorizza quando gli sposi accedono con la stessa email.
-- ---------------------------------------------------------------------------
create table public.invitation_access (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  email extensions.citext not null check (char_length(email) <= 254),
  user_id uuid references auth.users (id) on delete set null,
  mode public.access_mode not null default 'review',
  token_hash text unique,
  token_expires_at timestamptz,
  token_used_at timestamptz,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (invitation_id, email),
  check (token_hash is null or token_expires_at is not null)
);

create index invitation_access_user_idx on public.invitation_access (user_id);

-- ---------------------------------------------------------------------------
-- Autorizzazione sugli inviti
-- ---------------------------------------------------------------------------
create function private.can_read_invitation(p_invitation uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.invitations i
    where i.id = p_invitation
      and (
        i.owner_id = auth.uid()
        or (i.studio_id is not null and private.is_studio_member(i.studio_id))
        or exists (
          select 1 from public.invitation_access a
          where a.invitation_id = i.id and a.user_id = auth.uid()
        )
      )
  );
$$;

create function private.can_edit_invitation(p_invitation uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.invitations i
    where i.id = p_invitation
      and i.status <> 'archived'
      and (
        i.owner_id = auth.uid()
        or (i.studio_id is not null and private.can_edit_studio_work(i.studio_id))
        or exists (
          select 1 from public.invitation_access a
          where a.invitation_id = i.id and a.user_id = auth.uid() and a.mode = 'edit'
        )
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- review_comments e approvals (approvazione degli sposi, scenario planner)
-- ---------------------------------------------------------------------------
create table public.review_comments (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  section_ref text not null check (char_length(section_ref) <= 120),
  body text not null check (char_length(body) between 1 and 2000),
  -- Chi commenta dal link magico non ha un account: si salva il nome mostrato
  author_id uuid references auth.users (id) on delete set null,
  author_name text check (char_length(author_name) <= 120),
  status public.comment_status not null default 'open',
  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index review_comments_invitation_idx on public.review_comments (invitation_id);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  access_id uuid references public.invitation_access (id) on delete set null,
  approved_by_email extensions.citext not null,
  approved_at timestamptz not null default now()
);

create index approvals_invitation_idx on public.approvals (invitation_id);

-- ---------------------------------------------------------------------------
-- guests: nuclei invitati. Le risposte (con le esigenze alimentari) NON sono qui: stanno in D1.
-- ---------------------------------------------------------------------------
create table public.guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  household_name text not null check (char_length(household_name) between 1 and 160),
  people_count integer not null default 1 check (people_count between 1 and 30),
  -- Indici dei giorni invitati (0, 1, 2)
  invited_days smallint[] not null default array[0]::smallint[] check (
    cardinality(invited_days) between 1 and 3 and invited_days <@ array[0, 1, 2]::smallint[]
  ),
  table_label text check (char_length(table_label) <= 60),
  pin_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index guests_invitation_idx on public.guests (invitation_id);

create trigger guests_touch before update on public.guests
for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.templates enable row level security;
alter table public.music_tracks enable row level security;
alter table public.invitations enable row level security;
alter table public.invitation_access enable row level security;
alter table public.review_comments enable row level security;
alter table public.approvals enable row level security;
alter table public.guests enable row level security;

revoke all on public.templates, public.music_tracks, public.invitations, public.invitation_access,
  public.review_comments, public.approvals, public.guests from anon, authenticated;

-- templates / music_tracks: lettura dei pubblicati per tutti, gestione solo admin.
grant select on public.templates, public.music_tracks to anon, authenticated;
grant insert, update, delete on public.templates, public.music_tracks to authenticated;

create policy templates_select on public.templates for select to anon, authenticated
  using (is_published or (select private.is_admin()));
create policy templates_admin_write on public.templates for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy music_select on public.music_tracks for select to anon, authenticated
  using (is_published or (select private.is_admin()));
create policy music_admin_write on public.music_tracks for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- invitations
-- Dal client si creano solo bozze e si modificano solo i contenuti.
-- Stato, livello, pubblicazione e PIN passano dal server (codice regalo, Stripe in futuro).
grant select on public.invitations to authenticated;
grant insert (owner_id, studio_id, product, tier, template_id, slug, days, content, languages, event_date)
  on public.invitations to authenticated;
grant update (tier, template_id, slug, days, content, languages, event_date) on public.invitations to authenticated;

-- La versione (Essential/Complete) si sceglie alla creazione e si cambia solo in bozza:
-- dopo la pubblicazione è quella sbloccata (codice regalo o, più avanti, pagamento).
create function private.guard_invitation_tier() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.tier is distinct from old.tier and old.status <> 'draft'
     and current_user = 'authenticated' and not private.is_admin() then
    raise exception 'La versione si cambia solo finché l''invito è in bozza'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger invitations_guard_tier before update on public.invitations
for each row execute function private.guard_invitation_tier();

-- Proprietario e studio si controllano sulla riga stessa: così anche
-- "insert … returning" vede la riga appena creata (la funzione non la vedrebbe).
create policy invitations_select on public.invitations for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (studio_id is not null and (select private.is_studio_member(studio_id)))
    or (select private.can_read_invitation(id))
    or (select private.is_admin())
  );

create policy invitations_insert on public.invitations for insert to authenticated
  with check (
    status = 'draft'
    and published_at is null
    and (
      -- Coppia: invito suo, senza studio
      (studio_id is null and owner_id = (select auth.uid()))
      -- Planner: studio approvato come partner, con permesso di modifica
      or (
        studio_id is not null
        and owner_id is null
        and (select private.can_edit_studio_work(studio_id))
        and exists (select 1 from public.studios s where s.id = studio_id and s.status = 'partner')
      )
    )
  );

create policy invitations_update on public.invitations for update to authenticated
  using ((select private.can_edit_invitation(id)))
  with check ((select private.can_edit_invitation(id)));

-- L'admin può ripubblicare/sbloccare gli inviti (backoffice), ma lato server; nessuna policy di update qui.

-- invitation_access: gestito dai membri dello studio con permesso di modifica; gli sposi vedono il proprio.
grant select on public.invitation_access to authenticated;
grant insert (invitation_id, email, mode) on public.invitation_access to authenticated;
grant update (mode) on public.invitation_access to authenticated;
grant delete on public.invitation_access to authenticated;

create function private.invitation_studio(p_invitation uuid) returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select i.studio_id from public.invitations i where i.id = p_invitation;
$$;

create policy access_select on public.invitation_access for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_studio_member(private.invitation_studio(invitation_id)))
  );

create policy access_insert on public.invitation_access for insert to authenticated
  with check ((select private.can_edit_studio_work(private.invitation_studio(invitation_id))));

create policy access_update on public.invitation_access for update to authenticated
  using ((select private.can_edit_studio_work(private.invitation_studio(invitation_id))))
  with check ((select private.can_edit_studio_work(private.invitation_studio(invitation_id))));

create policy access_delete on public.invitation_access for delete to authenticated
  using ((select private.can_edit_studio_work(private.invitation_studio(invitation_id))));

-- review_comments: chi legge l'invito legge i commenti; li scrivono gli sposi collegati,
-- li segna "Sistemato" chi può modificare l'invito.
grant select on public.review_comments to authenticated;
grant insert (invitation_id, section_ref, body, author_name) on public.review_comments to authenticated;
grant update (status) on public.review_comments to authenticated;

create policy comments_select on public.review_comments for select to authenticated
  using ((select private.can_read_invitation(invitation_id)));

create policy comments_insert on public.review_comments for insert to authenticated
  with check (
    status = 'open'
    and author_id is not distinct from (select auth.uid())
    and (select private.can_read_invitation(invitation_id))
  );

create policy comments_update on public.review_comments for update to authenticated
  using ((select private.can_edit_invitation(invitation_id)))
  with check ((select private.can_edit_invitation(invitation_id)));

create function private.stamp_comment() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.author_id := coalesce(new.author_id, auth.uid());
  elsif new.status is distinct from old.status then
    new.resolved_by := case when new.status = 'resolved' then auth.uid() end;
    new.resolved_at := case when new.status = 'resolved' then now() end;
  end if;
  return new;
end;
$$;

create trigger review_comments_stamp before insert or update on public.review_comments
for each row execute function private.stamp_comment();

-- approvals: si creano solo lato server (dal link magico); in lettura per chi vede l'invito.
grant select on public.approvals to authenticated;

create policy approvals_select on public.approvals for select to authenticated
  using ((select private.can_read_invitation(invitation_id)));

-- guests: chi modifica l'invito gestisce gli ospiti, chi lo legge li vede.
-- L'admin NON vede gli ospiti (dati personali degli invitati).
grant select on public.guests to authenticated;
grant insert (invitation_id, household_name, people_count, invited_days, table_label) on public.guests to authenticated;
grant update (household_name, people_count, invited_days, table_label) on public.guests to authenticated;
grant delete on public.guests to authenticated;

create policy guests_select on public.guests for select to authenticated
  using ((select private.can_read_invitation(invitation_id)));
create policy guests_insert on public.guests for insert to authenticated
  with check ((select private.can_edit_invitation(invitation_id)));
create policy guests_update on public.guests for update to authenticated
  using ((select private.can_edit_invitation(invitation_id)))
  with check ((select private.can_edit_invitation(invitation_id)));
create policy guests_delete on public.guests for delete to authenticated
  using ((select private.can_edit_invitation(invitation_id)));

grant execute on all functions in schema private to authenticated, service_role;
