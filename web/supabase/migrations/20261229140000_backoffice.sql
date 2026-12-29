-- Fase 4: backoffice. Tutto passa dalla sessione dell'admin (nessuna chiave di servizio nell'app):
-- le funzioni controllano private.is_admin() e scrivono nel registro (audit_log).

-- La verifica in due passaggi vale 8 ore: poi si ripete, anche se la sessione è ancora viva.
create or replace function private.is_admin() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
     and exists (
       select 1 from jsonb_array_elements(case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]' end) a
       where a ->> 'method' in ('totp', 'webauthn', 'mfa/webauthn')
         and (a ->> 'timestamp')::bigint > extract(epoch from now() - interval '8 hours'))
     and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

create function private.require_admin() returns void
language plpgsql stable
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
end;
$$;

create function private.log_action(p_action text, p_table text, p_id text, p_details jsonb) returns void
language sql security definer
set search_path = ''
as $$
  insert into public.audit_log (actor_id, action, target_table, target_id, details) values (auth.uid(), p_action, p_table, p_id, p_details);
$$;
revoke all on function private.log_action(text, text, text, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Impostazioni del lancio (una riga)
-- ---------------------------------------------------------------------------
create table public.launch_settings (
  id boolean primary key default true check (id),
  seats integer not null default 50 check (seats between 0 and 100000),
  referral_goal integer not null default 30 check (referral_goal between 0 and 100),
  code_days integer not null default 90 check (code_days between 1 and 730)
);
insert into public.launch_settings default values;
alter table public.launch_settings enable row level security;
revoke all on public.launch_settings from anon, authenticated;
grant select, update (seats, referral_goal, code_days) on public.launch_settings to authenticated;
create policy launch_settings_admin on public.launch_settings for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Codici regalo: dal client solo in lettura, si creano e si revocano con le funzioni qui sotto.
-- ---------------------------------------------------------------------------
revoke insert, update on public.gift_codes from authenticated;
revoke update on public.waitlist_entries from authenticated;

create function private.new_gift_code() returns text
language plpgsql volatile
set search_path = ''
as $$
declare
  v_abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- senza I, O, 0 e 1
  v_bytes bytea := decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex');
  v_code text := 'UNFOLD-';
begin
  -- I byte 6 e 8 di un uuid hanno bit fissi: si usano solo gli altri.
  for i in 0..3 loop
    v_code := v_code || substr(v_abc, 1 + get_byte(v_bytes, i) % 32, 1) || substr(v_abc, 1 + get_byte(v_bytes, 16 + i) % 32, 1);
  end loop;
  return v_code;
end;
$$;

create function public.admin_create_codes(p_tier public.tier, p_source public.gift_code_source, p_count integer, p_expires date, p_note text)
returns setof text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  perform private.require_admin();
  if p_count not between 1 and 200 or p_expires <= current_date or p_expires > current_date + 730 then
    raise exception 'codes_invalid' using errcode = '22023';
  end if;
  for i in 1..p_count loop
    loop
      v_code := private.new_gift_code();
      begin
        insert into public.gift_codes (code, tier, source, note, expires_at)
          values (v_code, p_tier, p_source, nullif(trim(p_note), ''), ((p_expires + 1)::timestamp at time zone 'Europe/Rome'));
        exit;
      exception when unique_violation then null;
      end;
    end loop;
    return next v_code;
  end loop;
  perform private.log_action('gift_code.create', 'gift_codes', null, jsonb_build_object('count', p_count, 'tier', p_tier, 'source', p_source));
end;
$$;

create function public.admin_revoke_code(p_id uuid) returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.gift_codes set revoked_at = now() where id = p_id and used_at is null and revoked_at is null;
  if not found then
    raise exception 'code_not_revocable' using errcode = 'P0001';
  end if;
  -- Chi era in lista d'attesa torna in coda.
  update public.waitlist_entries set gift_code_id = null where gift_code_id = p_id;
  perform private.log_action('gift_code.revoke', 'gift_codes', p_id::text, '{}');
end;
$$;

-- "Invia codice": un codice Complete per una coppia in lista. Se ne ha già uno valido, lo restituisce
-- (serve a rimandare l'email). L'email la manda l'app.
create function public.admin_assign_code(p_entry uuid)
returns table (code text, email text, name text, locale text, expires_at timestamptz)
language plpgsql security definer
set search_path = ''
as $$
declare
  v_entry public.waitlist_entries;
  v_code public.gift_codes;
  v_new text;
begin
  perform private.require_admin();
  select * into v_entry from public.waitlist_entries w where w.id = p_entry for update;
  if v_entry.id is null or v_entry.confirmed_at is null then
    raise exception 'entry_not_found' using errcode = 'P0001';
  end if;
  select * into v_code from public.gift_codes g where g.id = v_entry.gift_code_id;
  if v_code.used_at is not null then
    raise exception 'code_already_used' using errcode = 'P0001';
  end if;
  if v_code.id is null or v_code.revoked_at is not null or v_code.expires_at <= now() then
    select c into v_new from public.admin_create_codes('complete', case when v_entry.referred_by is null then 'waitlist' else 'referral' end::public.gift_code_source,
      1, (current_date + (select s.code_days from public.launch_settings s))::date, null) c;
    select * into v_code from public.gift_codes g where g.code = v_new;
    update public.waitlist_entries set gift_code_id = v_code.id where id = p_entry;
  end if;
  perform private.log_action('gift_code.assign', 'waitlist_entries', p_entry::text, jsonb_build_object('gift_code_id', v_code.id));
  return query select v_code.code, v_entry.email::text, v_entry.name, v_entry.locale, v_code.expires_at;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lista d'attesa e referral
-- ---------------------------------------------------------------------------
-- Copia degli iscritti da Brevo: aggiorna chi c'è già, aggiunge gli altri.
create function public.admin_sync_waitlist(p_rows jsonb) returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  perform private.require_admin();
  insert into public.waitlist_entries as w (email, name, wedding_month, wedding_year, locale, ref_code, referred_by, source, confirmed_at, subscribed_at, synced_at)
  select distinct on (lower(r.email)) r.email, left(r.name, 120),
         case when r.month between 1 and 12 then r.month end,
         case when r.year between 2025 and 2100 then r.year end,
         case when r.locale = 'en' then 'en' else 'it' end,
         case when r.ref_code ~ '^[a-z0-9]{4,20}$' then r.ref_code end,
         case when r.referred_by ~ '^[a-z0-9]{4,20}$' then r.referred_by end,
         left(r.source, 60), coalesce(r.subscribed_at, now()), coalesce(r.subscribed_at, now()), now()
  from jsonb_to_recordset(p_rows) as r (email text, name text, month integer, year integer, locale text, ref_code text, referred_by text, source text, subscribed_at timestamptz)
  where r.email is not null and char_length(r.email) <= 254
  order by lower(r.email)
  on conflict (email) do update set
    name = coalesce(excluded.name, w.name), wedding_month = coalesce(excluded.wedding_month, w.wedding_month),
    wedding_year = coalesce(excluded.wedding_year, w.wedding_year), locale = excluded.locale,
    ref_code = coalesce(excluded.ref_code, w.ref_code), referred_by = coalesce(excluded.referred_by, w.referred_by),
    source = coalesce(w.source, excluded.source), confirmed_at = coalesce(w.confirmed_at, excluded.confirmed_at), synced_at = now();
  get diagnostics v_count = row_count;
  perform private.log_action('waitlist.sync', 'waitlist_entries', null, jsonb_build_object('rows', v_count));
  return v_count;
end;
$$;

-- Coda: chi è confermato, con amici portati, stato della bozza e del codice.
-- Ordine: data del matrimonio (chi non l'ha indicata in fondo), poi chi ha portato più amici.
create function public.admin_waitlist(p_waiting boolean, p_search text, p_limit integer, p_offset integer)
returns table (id uuid, email text, name text, wedding_month smallint, wedding_year smallint, source text, referred_by text,
  subscribed_at timestamptz, friends integer, draft text, code text, code_state text, total bigint)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
  with codes as (
    select r.code as ref, u.email::extensions.citext as email from public.referral_codes r join auth.users u on u.id = r.user_id
    union
    select w.ref_code, w.email from public.waitlist_entries w where w.ref_code is not null
  ), friends as (
    select c.email, count(distinct w.id)::integer as n
    from public.waitlist_entries w join codes c on c.ref = w.referred_by
    where w.confirmed_at is not null group by c.email
  ), drafts as (
    select u.email::extensions.citext as email,
           max(case when i.published_slug is not null then 3 when i.slug is not null then 2 else 1 end) as state
    from public.invitations i join auth.users u on u.id = i.owner_id
    where i.product = 'invitation' group by u.email
  )
  select w.id, w.email::text, w.name, w.wedding_month, w.wedding_year, w.source, w.referred_by, w.subscribed_at,
         coalesce(f.n, 0), case d.state when 3 then 'online' when 2 then 'ready' when 1 then 'started' else 'none' end,
         g.code, case when g.id is null then null when g.used_at is not null then 'used' when g.revoked_at is not null then 'revoked'
                      when g.expires_at <= now() then 'expired' else 'sent' end,
         count(*) over ()
  from public.waitlist_entries w
  left join friends f on f.email = w.email
  left join drafts d on d.email = w.email
  left join public.gift_codes g on g.id = w.gift_code_id
  where w.confirmed_at is not null
    and (not p_waiting or ((g.id is null or (g.used_at is null and g.expires_at <= now())) and coalesce(d.state, 0) < 3))
    and (coalesce(p_search, '') = '' or w.email::text ilike '%' || p_search || '%' or w.name ilike '%' || p_search || '%')
  order by w.wedding_year nulls last, w.wedding_month nulls last, coalesce(f.n, 0) desc, w.subscribed_at
  limit least(p_limit, 500) offset p_offset;
end;
$$;

-- Chi ha portato chi.
create function public.admin_referrals()
returns table (code text, referrer text, friends integer, friend_names text[], with_code integer)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
  select w.referred_by,
         coalesce((select coalesce(o.name, o.email::text) from public.waitlist_entries o where o.ref_code = w.referred_by),
                  (select u.email::text from public.referral_codes r join auth.users u on u.id = r.user_id where r.code = w.referred_by)),
         count(*)::integer, array_agg(coalesce(w.name, w.email::text) order by w.subscribed_at), count(w.gift_code_id)::integer
  from public.waitlist_entries w
  where w.referred_by is not null and w.confirmed_at is not null
  group by w.referred_by
  order by count(*) desc, w.referred_by
  limit 500;
end;
$$;

-- ---------------------------------------------------------------------------
-- Panoramica di lancio
-- ---------------------------------------------------------------------------
create function public.admin_overview() returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (
    with w as (select * from public.waitlist_entries where confirmed_at is not null),
    weeks as (
      select g::date as start, (select count(*) from w where w.subscribed_at >= g at time zone 'Europe/Rome' and w.subscribed_at < (g + interval '7 days') at time zone 'Europe/Rome') as n
      from generate_series(date_trunc('week', now() at time zone 'Europe/Rome') - interval '35 days', date_trunc('week', now() at time zone 'Europe/Rome'), interval '7 days') g
    ), sources as (
      select case when referred_by is not null then 'referral' else coalesce(nullif(source, ''), 'altro') end as name, count(*) as n
      from w group by 1 order by 2 desc limit 8
    )
    select jsonb_build_object(
      'signups', (select count(*) from w),
      'thisWeek', (select n from weeks order by start desc limit 1),
      'referred', (select count(*) from w where referred_by is not null),
      'assigned', (select count(*) from public.gift_codes where source <> 'partner' and (used_at is not null or id in (select gift_code_id from public.waitlist_entries))),
      'used', (select count(*) from public.gift_codes where used_at is not null),
      'published', (select count(*) from public.invitations where product = 'invitation' and published_slug is not null),
      'weeks', (select jsonb_agg(jsonb_build_object('start', start, 'n', n) order by start) from weeks),
      'sources', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'n', n)) from sources), '[]'),
      'reviews', (select count(*) from public.reviews where status = 'pending'),
      'settings', (select to_jsonb(s) - 'id' from public.launch_settings s)
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Funnel dell'editor: un evento per invito e passo.
-- ---------------------------------------------------------------------------
delete from public.funnel_events a using public.funnel_events b
  where a.invitation_id = b.invitation_id and a.event = b.event and a.id > b.id;
create unique index funnel_events_once on public.funnel_events (invitation_id, event);

create function public.admin_funnel(p_days integer)
returns table (event text, n integer, median_hours numeric)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
  with inv as (
    select i.id, i.created_at, i.unlocked_at, i.published_at from public.invitations i
    where i.product = 'invitation' and i.created_at > now() - make_interval(days => least(p_days, 730))
  )
  select 'draft.created', count(*)::integer, null::numeric from inv
  union all
  select f.event, count(*)::integer, null::numeric from public.funnel_events f join inv on inv.id = f.invitation_id where f.event <> 'draft.created' group by f.event
  union all
  select 'unlocked', count(*)::integer, null::numeric from inv where inv.unlocked_at is not null
  union all
  select 'published', count(*)::integer,
    round((percentile_cont(0.5) within group (order by extract(epoch from inv.published_at - inv.created_at) / 3600))::numeric, 1)
    from inv where inv.published_at is not null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Inviti: elenco per il backoffice e contenuti com'erano all'ultima pubblicazione.
-- ---------------------------------------------------------------------------
-- Serve a ripubblicare per assistenza senza mandare online modifiche non ancora pubblicate dagli sposi.
alter table public.invitations
  add column published_content jsonb,
  add column published_template text references public.templates (id);

create function private.snapshot_publication() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.publish_count > old.publish_count then
    new.published_content := new.content || jsonb_build_object('tier', new.tier);
    new.published_template := new.template_id;
  end if;
  return new;
end;
$$;
create trigger invitations_snapshot before update on public.invitations
for each row execute function private.snapshot_publication();

create function public.admin_invitations(p_filter text, p_search text, p_limit integer, p_offset integer)
returns table (id uuid, couple text, template text, tier public.tier, slug text, state text, days integer, event_date date, expires_at timestamptz,
  created_at timestamptz, publish_count integer, can_republish boolean, total bigint)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
  with rows as (
    select i.*, concat_ws(' & ', i.content #>> '{couple,partner1}', i.content #>> '{couple,partner2}') as names,
      case when i.published_slug is not null and i.expires_at <= now() then 'expired' when i.published_slug is not null then 'online'
           when i.unlocked_at is not null then 'unlocked' else 'draft' end as st
    from public.invitations i where i.product = 'invitation'
  )
  select r.id, r.names, t.name, r.tier, coalesce(r.published_slug, r.slug), r.st, case when jsonb_typeof(r.days) = 'array' then jsonb_array_length(r.days) else 0 end, r.event_date, r.expires_at,
         r.created_at, r.publish_count, r.published_slug is not null and r.published_content is not null, count(*) over ()
  from rows r join public.templates t on t.id = r.template_id
  where (coalesce(p_filter, '') in ('', 'all') or r.st = p_filter)
    and (coalesce(p_search, '') = '' or r.names ilike '%' || p_search || '%' or r.slug ilike '%' || p_search || '%' or r.published_slug ilike '%' || p_search || '%')
  order by r.created_at desc
  limit least(p_limit, 500) offset p_offset;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'admin_create_codes(public.tier, public.gift_code_source, integer, date, text)', 'admin_revoke_code(uuid)', 'admin_assign_code(uuid)',
    'admin_sync_waitlist(jsonb)', 'admin_waitlist(boolean, text, integer, integer)', 'admin_referrals()', 'admin_overview()',
    'admin_funnel(integer)', 'admin_invitations(text, text, integer, integer)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
grant execute on function private.require_admin() to authenticated;
