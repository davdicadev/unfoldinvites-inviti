-- Fase 5: il Save the Date come prodotto a parte.
--
-- 1. Scadenza per prodotto (decisione del 1° dicembre): l'invito resta completo fino a
--    12 mesi dopo l'ultimo giorno di festa; il Save the Date fino al giorno delle nozze.
--    Poi entrambi diventano la pagina ricordo (nomi, data, ringraziamento), che resta online.
-- 2. Prezzo del Save the Date per chi ha un invito Complete pubblicato, deciso dall'admin.

create function private.invitation_expiry(p_product public.product_kind, p_last_day date) returns timestamptz
language sql immutable set search_path = '' as $$
  select case
    when p_product = 'invitation' then private.invitation_expiry(p_last_day)
    else ((p_last_day + 1)::timestamp) at time zone 'Europe/Rome'
  end;
$$;

-- Le funzioni di pubblicazione restano quelle della fase 3; cambia solo la scadenza.
create or replace function public.publish_invitation(p_invitation uuid, p_code text)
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

  v_expires := private.invitation_expiry(v_inv.product, coalesce(v_inv.event_end_date, v_inv.event_date));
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

create or replace function public.republish_invitation(p_invitation uuid)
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

  v_expires := private.invitation_expiry(v_inv.product, coalesce(v_inv.event_end_date, v_inv.event_date));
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

-- ---------------------------------------------------------------------------
-- Prezzo con Complete (solo Save the Date)
-- ---------------------------------------------------------------------------
alter table public.product_prices
  add column complete_price_cents integer check (complete_price_cents between 0 and 100000),
  add constraint product_prices_complete_only_std check (complete_price_cents is null or product = 'save_the_date'),
  add constraint product_prices_complete_lower check (complete_price_cents is null or complete_price_cents < list_price_cents);

grant update (complete_price_cents) on public.product_prices to authenticated;

create or replace function private.product_prices_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_by := (select auth.uid());
  perform private.audit('price.updated', 'product_prices', new.id, jsonb_build_object(
    'before', jsonb_build_object('list', old.list_price_cents, 'sale', old.sale_price_cents, 'label', old.sale_label, 'from', old.sale_starts_at, 'to', old.sale_ends_at, 'complete', old.complete_price_cents),
    'after', jsonb_build_object('list', new.list_price_cents, 'sale', new.sale_price_cents, 'label', new.sale_label, 'from', new.sale_starts_at, 'to', new.sale_ends_at, 'complete', new.complete_price_cents)));
  return new;
end;
$$;
