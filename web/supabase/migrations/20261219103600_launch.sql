-- Unfold · Lancio: codici regalo, lista d'attesa, referral, pareri, funnel e audit log.

create type public.gift_code_source as enum ('waitlist', 'referral', 'partner');
create type public.referral_status as enum ('pending', 'confirmed', 'rewarded', 'rejected');
create type public.review_kind as enum ('text', 'video');
create type public.review_status as enum ('pending', 'approved', 'rejected');

-- ---------------------------------------------------------------------------
-- gift_codes: monouso, con scadenza. Nessun accesso diretto dal client:
-- la validazione e l'uso passano dal server (passo "Pubblica").
-- ---------------------------------------------------------------------------
create table public.gift_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^UNFOLD-[A-Z0-9]{4,12}$'),
  product public.product not null default 'invitation',
  tier public.tier not null default 'complete',
  source public.gift_code_source not null,
  note text check (char_length(note) <= 300),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz,
  invitation_id uuid references public.invitations (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  check ((used_by is null) = (used_at is null))
);

-- ---------------------------------------------------------------------------
-- waitlist_entries: copia degli iscritti alla lista d'attesa (Brevo), sincronizzata lato server.
-- ---------------------------------------------------------------------------
create table public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  email extensions.citext not null unique check (char_length(email) <= 254),
  name text check (char_length(name) <= 120),
  wedding_month smallint check (wedding_month between 1 and 12),
  wedding_year smallint check (wedding_year between 2025 and 2100),
  locale text not null default 'it' check (locale in ('it', 'en')),
  ref_code text unique check (ref_code ~ '^[a-z0-9]{4,20}$'),
  referred_by text check (referred_by ~ '^[a-z0-9]{4,20}$'),
  source text check (char_length(source) <= 60), -- ?ref= / campagna
  confirmed_at timestamptz,
  subscribed_at timestamptz not null default now(),
  gift_code_id uuid references public.gift_codes (id) on delete set null,
  synced_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- referrals: chi ha invitato chi (coppie e codici partner dei planner).
-- ---------------------------------------------------------------------------
create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid references auth.users (id) on delete set null,
  referrer_studio_id uuid references public.studios (id) on delete set null,
  referred_email extensions.citext not null check (char_length(referred_email) <= 254),
  referred_user_id uuid references auth.users (id) on delete set null,
  code text not null check (char_length(code) <= 40),
  status public.referral_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (code, referred_email),
  check (referrer_user_id is not null or referrer_studio_id is not null)
);

create trigger referrals_touch before update on public.referrals
for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- reviews: pareri scritti o video, con consenso esplicito; l'admin approva prima dell'uso.
-- ---------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  invitation_id uuid references public.invitations (id) on delete set null,
  kind public.review_kind not null,
  body text check (char_length(body) <= 3000),
  media_path text check (char_length(media_path) <= 300),
  -- Dichiarazione: il prodotto è stato ricevuto in regalo
  gifted_disclosure boolean not null default true,
  consent_publish boolean not null,
  consent_at timestamptz not null default now(),
  status public.review_status not null default 'pending',
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check ((kind = 'text' and body is not null) or (kind = 'video' and media_path is not null))
);

-- ---------------------------------------------------------------------------
-- funnel_events: passi dell'editor e del lancio, senza dati personali nel payload.
-- ---------------------------------------------------------------------------
create table public.funnel_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  invitation_id uuid references public.invitations (id) on delete set null,
  event text not null check (event ~ '^[a-z0-9_.]{2,60}$'),
  props jsonb not null default '{}'::jsonb check (jsonb_typeof(props) = 'object' and pg_column_size(props) <= 2048),
  created_at timestamptz not null default now()
);

create index funnel_events_event_idx on public.funnel_events (event, created_at);

-- ---------------------------------------------------------------------------
-- audit_log: azioni dell'admin e del server. Solo in aggiunta, mai modificabile.
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (char_length(action) <= 80),
  target_table text check (char_length(target_table) <= 60),
  target_id text check (char_length(target_id) <= 80),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_created_idx on public.audit_log (created_at desc);

create function private.forbid_change() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_log è solo in aggiunta' using errcode = '42501';
end;
$$;

create trigger audit_log_append_only before update or delete on public.audit_log
for each row execute function private.forbid_change();

-- Scrive nell'audit log a nome dell'utente corrente (per le azioni dell'admin).
create function public.log_admin_action(p_action text, p_target_table text, p_target_id text, p_details jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Solo admin' using errcode = '42501';
  end if;
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
  values (auth.uid(), p_action, p_target_table, p_target_id, coalesce(p_details, '{}'));
end;
$$;

revoke all on function public.log_admin_action(text, text, text, jsonb) from public, anon;
grant execute on function public.log_admin_action(text, text, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.gift_codes enable row level security;
alter table public.waitlist_entries enable row level security;
alter table public.referrals enable row level security;
alter table public.reviews enable row level security;
alter table public.funnel_events enable row level security;
alter table public.audit_log enable row level security;

revoke all on public.gift_codes, public.waitlist_entries, public.referrals, public.reviews,
  public.funnel_events, public.audit_log from anon, authenticated;

-- gift_codes: solo admin (genera, revoca, esporta).
grant select, insert, update on public.gift_codes to authenticated;
create policy gift_codes_admin on public.gift_codes for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- waitlist_entries: solo admin (la scrittura arriva dalla sincronizzazione con service_role).
grant select, update on public.waitlist_entries to authenticated;
create policy waitlist_admin on public.waitlist_entries for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- referrals: l'admin vede tutto; chi ha invitato vede i propri (per "amici confermati").
grant select, update on public.referrals to authenticated;
create policy referrals_select on public.referrals for select to authenticated
  using (
    referrer_user_id = (select auth.uid())
    or (referrer_studio_id is not null and (select private.is_studio_member(referrer_studio_id)))
    or (select private.is_admin())
  );
create policy referrals_admin_update on public.referrals for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- reviews: l'autore crea e vede i propri; l'admin approva.
grant select on public.reviews to authenticated;
grant insert (invitation_id, kind, body, media_path, gifted_disclosure, consent_publish) on public.reviews to authenticated;
grant update (status) on public.reviews to authenticated;
create policy reviews_select on public.reviews for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy reviews_insert on public.reviews for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and consent_publish
    and status = 'pending'
    and (invitation_id is null or (select private.can_read_invitation(invitation_id)))
  );
create policy reviews_admin_update on public.reviews for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- funnel_events: ognuno scrive solo i propri eventi; legge solo l'admin.
grant insert (invitation_id, event, props) on public.funnel_events to authenticated;
grant select on public.funnel_events to authenticated;
create policy funnel_insert on public.funnel_events for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy funnel_admin_select on public.funnel_events for select to authenticated
  using ((select private.is_admin()));

-- audit_log: in lettura solo all'admin; si scrive con log_admin_action o dal server.
grant select on public.audit_log to authenticated;
create policy audit_admin_select on public.audit_log for select to authenticated
  using ((select private.is_admin()));

grant execute on all functions in schema private to authenticated, service_role;
