-- Codice partner: le coppie arrivate con il codice si contano, ma non danno più un invito partner
-- in automatico (decisione del titolare). Gli inviti li attiva l'admin secondo l'accordo.
-- Gli inviti già ricevuti e il loro storico restano.
create or replace function private.partner_referral() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_studio uuid;
begin
  if new.confirmed_at is null or new.referred_by is null then return null; end if;
  select s.id into v_studio from public.studios s where s.partner_code = upper(new.referred_by) and s.status = 'partner'
    and lower(s.contact_email::text) <> lower(new.email::text)
    and not exists (select 1 from public.studio_members m join auth.users u on u.id = m.user_id where m.studio_id = s.id and lower(u.email) = lower(new.email::text));
  if v_studio is null then return null; end if;
  insert into public.referrals (referrer_studio_id, referred_email, code, status) values (v_studio, new.email, upper(new.referred_by), 'confirmed')
    on conflict (code, referred_email) do nothing;
  return null;
end;
$$;

-- Referral nel backoffice: anche il nome dello studio, per i codici partner.
create or replace function public.admin_referrals()
returns table (code text, referrer text, friends integer, friend_names text[], with_code integer)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
  select w.referred_by,
         coalesce((select coalesce(o.name, o.email::text) from public.waitlist_entries o where o.ref_code = w.referred_by),
                  (select s.name from public.studios s where s.partner_code = upper(w.referred_by)),
                  (select u.email::text from public.referral_codes r join auth.users u on u.id = r.user_id where r.code = w.referred_by)),
         count(*)::integer, array_agg(coalesce(w.name, w.email::text) order by w.subscribed_at), count(w.gift_code_id)::integer
  from public.waitlist_entries w
  where w.referred_by is not null and w.confirmed_at is not null
  group by w.referred_by
  order by count(*) desc, w.referred_by
  limit 500;
end;
$$;
