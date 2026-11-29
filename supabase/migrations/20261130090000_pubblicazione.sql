-- Fase 3 · Pubblicazione: codici regalo, link pubblicati, PIN.
--
-- Decisioni (29 novembre 2026)
-- * Un codice regalo è monouso e pubblica sia Essential sia Complete; resta legato al prodotto.
-- * Dopo la pubblicazione il link si può cambiare al massimo 5 volte; i link vecchi
--   rimandano al nuovo finché l'invito è online e restano dell'invito (nessun altro li prende).
-- * Online fino a 12 mesi dopo l'ultimo giorno di festa, poi la pagina di chiusura.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Codici regalo: la versione non conta più
-- ---------------------------------------------------------------------------
alter table public.gift_codes drop constraint gift_codes_tier_only_for_invitation;
alter table public.gift_codes add constraint gift_codes_tier_only_for_invitation check (product = 'invitation' or tier is null);
comment on column public.gift_codes.tier is 'Non usato: un codice pubblica sia Essential sia Complete.';

-- Tentativi di usare un codice (per bloccare chi prova a indovinarli).
create table public.gift_code_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  success boolean not null,
  created_at timestamptz not null default now()
);
create index gift_code_attempts_user on public.gift_code_attempts (user_id, created_at desc);
alter table public.gift_code_attempts enable row level security;
revoke all on public.gift_code_attempts from anon, authenticated;
create policy "tentativi: li vede lo staff verificato"
  on public.gift_code_attempts for select to authenticated using ((select private.is_staff()));
grant select on public.gift_code_attempts to authenticated;

-- ---------------------------------------------------------------------------
-- Inviti: link pubblicato, cambi di link, PIN, versione pubblicata
-- ---------------------------------------------------------------------------
alter table public.invitations
  add column published_slug text unique,
  add column slug_changes integer not null default 0 check (slug_changes between 0 and 5),
  add column pin text check (pin ~ '^\d{4,6}$'),
  add column publish_version integer not null default 0;
grant update (pin) on public.invitations to authenticated;

-- Tutti i link che un invito ha avuto da pubblicato: restano suoi.
create table public.invitation_slugs (
  slug text primary key,
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index invitation_slugs_invitation on public.invitation_slugs (invitation_id);
alter table public.invitation_slugs enable row level security;
revoke all on public.invitation_slugs from anon, authenticated;
grant select on public.invitation_slugs to authenticated;
create policy "link pubblicati: li vede il proprietario o lo staff verificato"
  on public.invitation_slugs for select to authenticated
  using (exists (select 1 from public.invitations i where i.id = invitation_id and (i.owner_id = (select auth.uid()) or (select private.is_staff()))));

-- Un link già avuto da un altro invito non si può prendere, nemmeno come bozza.
-- security definer: il cliente non vede i link degli altri (RLS), il controllo sì.
create function private.slug_taken_by_other(p_slug text, p_invitation uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.invitation_slugs s where s.slug = p_slug and s.invitation_id <> p_invitation);
$$;
revoke all on function private.slug_taken_by_other(text, uuid) from public, anon;
grant execute on function private.slug_taken_by_other(text, uuid) to authenticated;

create or replace function private.invitations_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.slug is not null
     and (tg_op = 'INSERT' or new.slug is distinct from old.slug) then
    if exists (select 1 from public.reserved_slugs r where r.slug = new.slug) then
      raise exception 'Questo link è riservato' using errcode = '23514';
    end if;
    if private.slug_taken_by_other(new.slug, new.id) then
      raise exception 'Questo link non è disponibile' using errcode = '23505';
    end if;
  end if;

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
      if old.status <> 'draft' and new.slug is distinct from old.slug
         and new.slug is distinct from old.published_slug and old.slug_changes >= 5 then
        raise exception 'Il link si può cambiare al massimo 5 volte' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- Disponibilità del link: anche i link avuti da altri inviti pubblicati sono occupati.
create or replace function public.slug_available(p_slug text, p_invitation uuid default null)
returns boolean
language sql stable security definer set search_path = '' as $$
  select p_slug ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$'
     and p_slug !~ '--'
     and not exists (select 1 from public.reserved_slugs r where r.slug = p_slug)
     and not exists (
       select 1 from public.invitations i
       where (i.slug = p_slug or i.published_slug = p_slug) and (p_invitation is null or i.id <> p_invitation)
     )
     and not exists (
       select 1 from public.invitation_slugs s
       where s.slug = p_slug and (p_invitation is null or s.invitation_id <> p_invitation)
     );
$$;

-- Fine della pubblicazione: mezzanotte (ora italiana) dopo l'ultimo giorno, più 12 mesi.
create function private.invitation_expiry(p_last_day date) returns timestamptz
language sql immutable set search_path = '' as $$
  select ((p_last_day + 1 + interval '12 months')::timestamp) at time zone 'Europe/Rome';
$$;

-- ---------------------------------------------------------------------------
-- Pubblicazione con codice regalo (prima volta)
-- ---------------------------------------------------------------------------
-- Restituisce { ok, reason?, slug, oldSlugs, expiresAt, version }.
-- Non solleva errori per i codici sbagliati: il tentativo deve restare registrato.
create function public.publish_invitation(p_invitation uuid, p_code text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_inv public.invitations;
  v_code public.gift_codes;
  v_failures integer;
  v_norm text := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
  v_expires timestamptz;
  v_reason text;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'reason', 'auth');
  end if;
  select * into v_inv from public.invitations where id = p_invitation and owner_id = v_user for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'notFound');
  end if;
  if v_inv.status <> 'draft' then
    return jsonb_build_object('ok', false, 'reason', 'alreadyPublished');
  end if;
  if v_inv.slug is null or v_inv.event_date is null then
    return jsonb_build_object('ok', false, 'reason', 'incomplete');
  end if;

  select count(*) into v_failures from public.gift_code_attempts
  where user_id = v_user and not success and created_at > now() - interval '1 hour';
  if v_failures >= 10 then
    return jsonb_build_object('ok', false, 'reason', 'tooMany');
  end if;

  select * into v_code from public.gift_codes where code = v_norm for update;
  v_reason := case
    when not found then 'invalid'
    when v_code.used_at is not null then 'used'
    when v_code.expires_at is not null and v_code.expires_at <= now() then 'expired'
    when v_code.product <> v_inv.product then 'product'
  end;
  if v_reason is not null then
    insert into public.gift_code_attempts (user_id, success) values (v_user, false);
    return jsonb_build_object('ok', false, 'reason', v_reason);
  end if;

  v_expires := private.invitation_expiry(coalesce(v_inv.event_end_date, v_inv.event_date));
  update public.gift_codes set used_by = v_user, used_at = now(), used_for = v_inv.id where code = v_code.code;
  update public.invitations
     set status = 'published', published_at = now(), published_slug = v_inv.slug,
         expires_at = v_expires, publish_version = publish_version + 1
   where id = v_inv.id;
  insert into public.invitation_slugs (slug, invitation_id) values (v_inv.slug, v_inv.id) on conflict do nothing;
  insert into public.gift_code_attempts (user_id, success) values (v_user, true);
  perform private.audit('invitation.published', 'invitations', v_inv.id::text, jsonb_build_object('code', v_code.code, 'tier', v_inv.tier));

  return jsonb_build_object('ok', true, 'slug', v_inv.slug, 'oldSlugs', '[]'::jsonb,
    'expiresAt', v_expires, 'version', v_inv.publish_version + 1);
end;
$$;
revoke all on function public.publish_invitation(uuid, text) from public, anon;
grant execute on function public.publish_invitation(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Ripubblicazione (stesso link o link nuovo, al massimo 5 cambi)
-- ---------------------------------------------------------------------------
create function public.republish_invitation(p_invitation uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_inv public.invitations;
  v_changes integer;
  v_old jsonb;
  v_expires timestamptz;
begin
  select * into v_inv from public.invitations where id = p_invitation and owner_id = v_user for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'notFound');
  end if;
  if v_inv.status <> 'published' then
    return jsonb_build_object('ok', false, 'reason', 'notPublished');
  end if;
  if v_inv.expires_at <= now() then
    return jsonb_build_object('ok', false, 'reason', 'expired');
  end if;
  v_changes := v_inv.slug_changes;
  if v_inv.slug is distinct from v_inv.published_slug then
    if v_changes >= 5 then
      return jsonb_build_object('ok', false, 'reason', 'slugLimit');
    end if;
    if exists (select 1 from public.invitation_slugs s where s.slug = v_inv.slug and s.invitation_id <> v_inv.id) then
      return jsonb_build_object('ok', false, 'reason', 'slugTaken');
    end if;
    v_changes := v_changes + 1;
    insert into public.invitation_slugs (slug, invitation_id) values (v_inv.slug, v_inv.id) on conflict do nothing;
  end if;

  v_expires := private.invitation_expiry(coalesce(v_inv.event_end_date, v_inv.event_date));
  update public.invitations
     set published_slug = v_inv.slug, slug_changes = v_changes, expires_at = v_expires,
         publish_version = publish_version + 1
   where id = v_inv.id;
  select coalesce(jsonb_agg(s.slug), '[]'::jsonb) into v_old
    from public.invitation_slugs s where s.invitation_id = v_inv.id and s.slug <> v_inv.slug;
  perform private.audit('invitation.republished', 'invitations', v_inv.id::text,
    jsonb_build_object('slug', v_inv.slug, 'slugChanges', v_changes));

  return jsonb_build_object('ok', true, 'slug', v_inv.slug, 'oldSlugs', v_old,
    'expiresAt', v_expires, 'version', v_inv.publish_version + 1, 'slugChanges', v_changes);
end;
$$;
revoke all on function public.republish_invitation(uuid) from public, anon;
grant execute on function public.republish_invitation(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Codici regalo creati dall'admin
-- ---------------------------------------------------------------------------
-- Alfabeto senza caratteri che si confondono (0/O, 1/I/L).
create function private.random_gift_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(8);
  out text := 'UNF-';
begin
  for i in 0..7 loop
    if i = 4 then out := out || '-'; end if;
    out := out || substr(alphabet, (get_byte(bytes, i) % length(alphabet)) + 1, 1);
  end loop;
  return out;
end;
$$;

create function public.admin_create_gift_codes(p_count integer, p_product public.product_kind, p_note text, p_expires_at timestamptz)
returns setof text
language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
  v_made integer := 0;
begin
  if not private.is_admin() then
    raise exception 'Solo un admin con verifica in due passaggi può creare codici' using errcode = '42501';
  end if;
  if p_count is null or p_count < 1 or p_count > 200 then
    raise exception 'Da 1 a 200 codici alla volta' using errcode = '22023';
  end if;
  if p_expires_at is not null and p_expires_at <= now() then
    raise exception 'La scadenza deve essere futura' using errcode = '22023';
  end if;
  while v_made < p_count loop
    v_code := private.random_gift_code();
    insert into public.gift_codes (code, product, note, expires_at, created_by)
    values (v_code, p_product, nullif(trim(p_note), ''), p_expires_at, (select auth.uid()))
    on conflict (code) do nothing;
    if found then
      v_made := v_made + 1;
      return next v_code;
    end if;
  end loop;
  perform private.audit('gift_codes.created', 'gift_codes', null,
    jsonb_build_object('count', p_count, 'product', p_product, 'expiresAt', p_expires_at));
end;
$$;
revoke all on function public.admin_create_gift_codes(integer, public.product_kind, text, timestamptz) from public, anon;
grant execute on function public.admin_create_gift_codes(integer, public.product_kind, text, timestamptz) to authenticated;

revoke all on function private.random_gift_code() from public, anon, authenticated;
revoke all on function private.invitation_expiry(date) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Controllo del codice prima di caricare i file (non lo consuma, conta gli errori)
-- ---------------------------------------------------------------------------
create function public.check_gift_code(p_invitation uuid, p_code text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_product public.product_kind;
  v_code public.gift_codes;
  v_reason text;
begin
  select product into v_product from public.invitations where id = p_invitation and owner_id = v_user;
  if not found then return 'notFound'; end if;
  if (select count(*) from public.gift_code_attempts
      where user_id = v_user and not success and created_at > now() - interval '1 hour') >= 10 then
    return 'tooMany';
  end if;
  select * into v_code from public.gift_codes where code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
  v_reason := case
    when not found then 'invalid'
    when v_code.used_at is not null then 'used'
    when v_code.expires_at is not null and v_code.expires_at <= now() then 'expired'
    when v_code.product <> v_product then 'product'
  end;
  if v_reason is not null then
    insert into public.gift_code_attempts (user_id, success) values (v_user, false);
    return v_reason;
  end if;
  return 'ok';
end;
$$;
revoke all on function public.check_gift_code(uuid, text) from public, anon;
grant execute on function public.check_gift_code(uuid, text) to authenticated;
