-- Suggerimenti degli indirizzi (Google Places), decisione del 28/12/2026.
-- Due tetti, oltre a quello giornaliero impostato nella console Google:
--   per invito: 300 ricerche e 40 luoghi scelti, per sempre;
--   per tutta la piattaforma: 300 ricerche e 300 luoghi scelti al giorno (UTC),
--   così la quota gratuita mensile di Google (10.000) non si supera.
-- Si scala prima di chiamare Google: un errore di Google consuma comunque una richiesta.

create table public.invitation_place_search (
  invitation_id uuid primary key references public.invitations (id) on delete cascade,
  searches integer not null default 0 check (searches between 0 and 300),
  picks integer not null default 0 check (picks between 0 and 40),
  updated_at timestamptz not null default now()
);

alter table public.invitation_place_search enable row level security;
revoke all on public.invitation_place_search from anon, authenticated;
grant select on public.invitation_place_search to authenticated;

create policy invitation_place_search_select on public.invitation_place_search
for select to authenticated
using ((select private.can_read_invitation(invitation_id)));

-- Contatore giornaliero di tutta la piattaforma: nessuno lo legge dall'app.
create table private.place_search_daily (
  day date primary key,
  searches integer not null default 0 check (searches between 0 and 300),
  picks integer not null default 0 check (picks between 0 and 300)
);
alter table private.place_search_daily enable row level security;
revoke all on private.place_search_daily from public, anon, authenticated;

-- p_kind: 'search' (un suggerimento mentre si scrive) o 'pick' (un luogo scelto).
-- Errori: place_not_allowed (non si può modificare l'invito), place_limit (tetto
-- dell'invito), place_daily_limit (tetto di oggi). Restituisce quante ne restano all'invito.
create function public.claim_place_search(p_invitation uuid, p_kind text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_used integer;
  v_today date := (now() at time zone 'utc')::date;
begin
  if p_kind not in ('search', 'pick') then
    raise exception 'place_kind' using errcode = '22023';
  end if;
  if not private.can_edit_invitation(p_invitation) then
    raise exception 'place_not_allowed' using errcode = '42501';
  end if;

  if p_kind = 'search' then
    insert into public.invitation_place_search as p (invitation_id, searches)
    values (p_invitation, 1)
    on conflict (invitation_id) do update
      set searches = p.searches + 1, updated_at = now()
      where p.searches < 300
    returning searches into v_used;
  else
    insert into public.invitation_place_search as p (invitation_id, picks)
    values (p_invitation, 1)
    on conflict (invitation_id) do update
      set picks = p.picks + 1, updated_at = now()
      where p.picks < 40
    returning picks into v_used;
  end if;
  if v_used is null then
    raise exception 'place_limit' using errcode = 'P0001';
  end if;

  -- Il tetto giornaliero: se è pieno, la richiesta dell'invito torna indietro.
  if p_kind = 'search' then
    insert into private.place_search_daily as d (day, searches) values (v_today, 1)
    on conflict (day) do update set searches = d.searches + 1 where d.searches < 300
    returning searches into v_used;
  else
    insert into private.place_search_daily as d (day, picks) values (v_today, 1)
    on conflict (day) do update set picks = d.picks + 1 where d.picks < 300
    returning picks into v_used;
  end if;
  if v_used is null then
    raise exception 'place_daily_limit' using errcode = 'P0001';
  end if;

  select case when p_kind = 'search' then 300 - searches else 40 - picks end into v_used
  from public.invitation_place_search where invitation_id = p_invitation;
  return v_used;
end;
$$;

revoke all on function public.claim_place_search(uuid, text) from public, anon;
grant execute on function public.claim_place_search(uuid, text) to authenticated;
