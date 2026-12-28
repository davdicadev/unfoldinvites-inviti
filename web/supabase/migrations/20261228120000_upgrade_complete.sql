-- Da Essential a Complete dopo lo sblocco (decisione del 28/12/2026, opzione A): si paga la
-- differenza (60 €); prima di Stripe si usa un codice regalo Complete. Stripe arriverà nello
-- stesso passo come altro modo di chiamare la stessa promozione.
--
-- Esiti: valid | unknown | used | expired | wrong_product | tier_too_low (codice Essential)
-- Errori: upgrade_not_allowed (non è un Essential sbloccato degli sposi), gift_code_limit.

create function private.assert_can_upgrade(p_invitation uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.invitations i
    where i.id = p_invitation and i.owner_id = auth.uid() and i.studio_id is null
      and i.product = 'invitation' and i.status <> 'archived'
      and i.unlocked_at is not null and i.tier = 'essential'
  ) then
    raise exception 'upgrade_not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- Per il passaggio vale solo un codice Complete per l'invito.
create function private.upgrade_code_status(p_invitation uuid, p_code text, p_lock boolean)
returns table (status text, tier public.tier, source public.gift_code_source, code_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
begin
  select * into v from private.gift_code_status(p_invitation, p_code, p_lock);
  if v.status = 'valid' and v.tier <> 'complete' then
    return query select 'tier_too_low', v.tier, v.source, null::uuid;
  else
    return query select v.status, v.tier, v.source, v.code_id;
  end if;
end;
$$;

create function public.check_upgrade_code(p_invitation uuid, p_code text)
returns table (status text, tier public.tier, source public.gift_code_source)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_can_upgrade(p_invitation);
  perform private.gift_code_attempt();
  return query select s.status, s.tier, s.source from private.upgrade_code_status(p_invitation, p_code, false) s;
end;
$$;

create function public.upgrade_with_gift_code(p_invitation uuid, p_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
begin
  perform private.assert_can_upgrade(p_invitation);
  perform private.gift_code_attempt();
  select * into v from private.upgrade_code_status(p_invitation, p_code, true);
  if v.status <> 'valid' then
    return v.status;
  end if;
  update public.gift_codes
    set used_by = auth.uid(), used_at = now(), invitation_id = p_invitation
    where id = v.code_id;
  update public.invitations set tier = 'complete' where id = p_invitation;
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
    values (auth.uid(), 'gift_code.upgrade', 'invitations', p_invitation::text, jsonb_build_object('gift_code_id', v.code_id));
  return 'valid';
end;
$$;

revoke all on function public.check_upgrade_code(uuid, text) from public, anon;
revoke all on function public.upgrade_with_gift_code(uuid, text) from public, anon;
grant execute on function public.check_upgrade_code(uuid, text) to authenticated;
grant execute on function public.upgrade_with_gift_code(uuid, text) to authenticated;
