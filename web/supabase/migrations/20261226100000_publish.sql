-- Passo Pubblica (D4-Pubblica): codice regalo e pubblicazione.
--
-- Il codice si verifica mentre lo si scrive (check_gift_code, non lo consuma) e si usa
-- premendo "Pubblica il nostro invito" (redeem_gift_code, atomica). Tutte e due contano
-- come tentativi: al massimo 10 l'ora per persona, così nessuno può provare codici a caso.
-- Poi l'app genera l'invito statico su R2 e chiama mark_published.
-- Stripe, più avanti, sarà un altro modo di arrivare a unlocked_at: il resto non cambia.

create table private.gift_code_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index gift_code_attempts_user_time on private.gift_code_attempts (user_id, created_at desc);
revoke all on private.gift_code_attempts from public, anon, authenticated;

-- Ultima pubblicazione: l'indirizzo con cui è online (per i redirect se cambia) e quante volte.
alter table public.invitations
  add column published_slug text,
  add column publish_count integer not null default 0 check (publish_count >= 0);

create function private.gift_code_attempt() returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('gift_code:' || auth.uid()::text, 0));
  if (select count(*) from private.gift_code_attempts
      where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'gift_code_limit' using errcode = 'P0001';
  end if;
  insert into private.gift_code_attempts (user_id) values (auth.uid());
end;
$$;

-- Esito di un codice per un invito. Non dice mai di chi è un codice già usato.
--   valid: si può usare (tier e source servono al messaggio "Invito Completo, in regalo dalla lista d'attesa")
--   unknown | used | expired | wrong_product | tier_too_low
create function private.gift_code_status(p_invitation uuid, p_code text, p_lock boolean)
returns table (status text, tier public.tier, source public.gift_code_source, code_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code public.gift_codes;
  v_inv public.invitations;
begin
  select * into v_inv from public.invitations where id = p_invitation;
  if p_lock then
    select * into v_code from public.gift_codes where code = upper(trim(p_code)) for update;
  else
    select * into v_code from public.gift_codes where code = upper(trim(p_code));
  end if;
  if v_code.id is null or v_code.revoked_at is not null then
    return query select 'unknown', null::public.tier, null::public.gift_code_source, null::uuid;
  elsif v_code.used_at is not null then
    return query select 'used', null::public.tier, null::public.gift_code_source, null::uuid;
  elsif v_code.expires_at <= now() then
    return query select 'expired', null::public.tier, null::public.gift_code_source, null::uuid;
  elsif v_code.product <> v_inv.product then
    return query select 'wrong_product', v_code.tier, v_code.source, null::uuid;
  elsif v_inv.product = 'invitation' and v_code.tier = 'essential' and v_inv.tier = 'complete' then
    return query select 'tier_too_low', v_code.tier, v_code.source, null::uuid;
  else
    return query select 'valid', v_code.tier, v_code.source, v_code.id;
  end if;
end;
$$;

-- Solo inviti degli sposi (i planner useranno gli inviti partner) e non ancora sbloccati.
create function private.assert_can_unlock(p_invitation uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.invitations i
    where i.id = p_invitation and i.owner_id = auth.uid() and i.studio_id is null and i.status <> 'archived'
  ) then
    raise exception 'publish_not_allowed' using errcode = '42501';
  end if;
  if exists (select 1 from public.invitations i where i.id = p_invitation and i.unlocked_at is not null) then
    raise exception 'already_unlocked' using errcode = 'P0001';
  end if;
end;
$$;

create function public.check_gift_code(p_invitation uuid, p_code text)
returns table (status text, tier public.tier, source public.gift_code_source)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_can_unlock(p_invitation);
  perform private.gift_code_attempt();
  return query select s.status, s.tier, s.source from private.gift_code_status(p_invitation, p_code, false) s;
end;
$$;

-- Usa il codice e sblocca l'invito. Un codice Complete su una bozza Essential la porta a Complete.
-- Restituisce lo stato del codice: solo con 'valid' l'invito è sbloccato.
create function public.redeem_gift_code(p_invitation uuid, p_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
begin
  perform private.assert_can_unlock(p_invitation);
  perform private.gift_code_attempt();
  select * into v from private.gift_code_status(p_invitation, p_code, true);
  if v.status <> 'valid' then
    return v.status;
  end if;
  update public.gift_codes
    set used_by = auth.uid(), used_at = now(), invitation_id = p_invitation
    where id = v.code_id;
  update public.invitations
    set unlocked_at = now(),
        tier = case when product = 'invitation' and v.tier = 'complete' then 'complete'::public.tier else tier end
    where id = p_invitation;
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
    values (auth.uid(), 'gift_code.redeem', 'invitations', p_invitation::text, jsonb_build_object('gift_code_id', v.code_id));
  return 'valid';
end;
$$;

-- Dopo che l'app ha scritto l'invito su R2: l'invito risulta online con questo indirizzo.
-- Online fino a 12 mesi dopo l'evento (CLAUDE.md, "Durata").
create function public.mark_published(p_invitation uuid, p_slug text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invitations;
begin
  select * into v_inv from public.invitations where id = p_invitation for update;
  if v_inv.id is null or not private.can_edit_invitation(p_invitation) then
    raise exception 'publish_not_allowed' using errcode = '42501';
  end if;
  if v_inv.unlocked_at is null then
    raise exception 'publish_locked' using errcode = 'P0001';
  end if;
  if v_inv.slug is null or v_inv.slug <> p_slug then
    raise exception 'publish_slug_changed' using errcode = 'P0001';
  end if;
  update public.invitations
    set status = 'published',
        published_at = coalesce(published_at, now()),
        expires_at = case when event_date is null then null else (event_date + interval '12 months')::timestamptz end,
        published_slug = p_slug,
        publish_count = publish_count + 1
    where id = p_invitation;
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
    values (auth.uid(), 'invitation.publish', 'invitations', p_invitation::text, jsonb_build_object('slug', p_slug));
  return now();
end;
$$;

revoke all on function private.gift_code_attempt(), private.gift_code_status(uuid, text, boolean),
  private.assert_can_unlock(uuid) from public, anon, authenticated;
revoke all on function public.check_gift_code(uuid, text), public.redeem_gift_code(uuid, text),
  public.mark_published(uuid, text) from public, anon;
grant execute on function public.check_gift_code(uuid, text), public.redeem_gift_code(uuid, text),
  public.mark_published(uuid, text) to authenticated;
