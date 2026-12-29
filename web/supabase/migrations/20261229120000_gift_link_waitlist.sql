-- Fase 3: link regalo degli sposi, lista d'attesa dentro l'app, un parere per invito.

-- Codice del link regalo per chi non arriva dalla lista d'attesa (gli altri hanno già ref_code).
create table public.referral_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{4,20}$'),
  created_at timestamptz not null default now()
);
alter table public.referral_codes enable row level security;
revoke all on public.referral_codes from anon, authenticated;
grant select on public.referral_codes to authenticated;
create policy referral_codes_select on public.referral_codes for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create index waitlist_referred_by_idx on public.waitlist_entries (referred_by) where referred_by is not null;

-- Email verificata (codice OTP) di chi chiama.
create function private.my_email() returns extensions.citext
language sql stable security definer
set search_path = ''
as $$
  select email::extensions.citext from auth.users where id = auth.uid() and email_confirmed_at is not null;
$$;
revoke all on function private.my_email() from public, anon;

-- Codice regalo di chi chiama: quello della lista d'attesa, altrimenti uno nuovo che resta suo.
create function private.my_ref_code() returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  select ref_code into v_code from public.waitlist_entries where email = private.my_email() and ref_code is not null;
  if v_code is not null then return v_code; end if;
  loop
    select code into v_code from public.referral_codes where user_id = auth.uid();
    if v_code is not null then return v_code; end if;
    v_code := 'u' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 11);
    if not exists (select 1 from public.waitlist_entries where ref_code = v_code) then
      insert into public.referral_codes (user_id, code) values (auth.uid(), v_code) on conflict do nothing;
    end if;
  end loop;
end;
$$;
revoke all on function private.my_ref_code() from public, anon;

-- Link regalo: codice, coppie confermate arrivate da quel link, e se si è già in lista d'attesa.
create function public.my_gift_link()
returns table (code text, friends integer, waitlisted boolean)
language plpgsql security definer
set search_path = ''
as $$
declare
  v_code text := private.my_ref_code();
begin
  return query select
    v_code,
    (select count(*)::integer from public.waitlist_entries w
      where w.confirmed_at is not null
        and (w.referred_by = v_code or w.referred_by = (select r.code from public.referral_codes r where r.user_id = auth.uid()))),
    exists (select 1 from public.waitlist_entries w where w.email = private.my_email());
end;
$$;
revoke all on function public.my_gift_link() from public, anon;
grant execute on function public.my_gift_link() to authenticated;

-- Iscrizione alla lista d'attesa da "Pubblica". L'email è quella dell'accesso, già verificata con
-- l'OTP: vale come conferma. Il consenso è una casella non preselezionata.
create function public.join_waitlist(p_name text, p_month integer, p_year integer, p_locale text, p_consent boolean)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_email extensions.citext := private.my_email();
  v_code text;
begin
  if v_email is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  if p_consent is not true then
    raise exception 'consent_required' using errcode = '22023';
  end if;
  v_code := private.my_ref_code();
  insert into public.waitlist_entries (email, name, wedding_month, wedding_year, locale, ref_code, source, confirmed_at)
  values (v_email, left(nullif(trim(p_name), ''), 120), p_month, p_year, p_locale, v_code, 'app', now())
  on conflict (email) do update set confirmed_at = coalesce(waitlist_entries.confirmed_at, now());
  return v_code;
end;
$$;
revoke all on function public.join_waitlist(text, integer, integer, text, boolean) from public, anon;
grant execute on function public.join_waitlist(text, integer, integer, text, boolean) to authenticated;

-- Un solo parere scritto per invito e persona.
create unique index reviews_one_text on public.reviews (user_id, invitation_id) where kind = 'text';
