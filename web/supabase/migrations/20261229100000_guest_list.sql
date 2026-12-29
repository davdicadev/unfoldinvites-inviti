-- Lista invitati (RSVP, opzione C). I giorni di un nucleo sono posizioni attorno al grande giorno
-- (0 = la vigilia, 1 = il grande giorno, 2 = il giorno dopo), non indici: così restano giusti
-- se gli sposi passano da uno a più giorni.
comment on column public.guests.invited_days is '0 = giorno prima, 1 = grande giorno, 2 = giorno dopo';
alter table public.guests alter column invited_days set default array[1]::smallint[];

-- Tetto contro gli abusi: 600 nuclei per invito.
create function private.guests_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.guests g where g.invitation_id = new.invitation_id) >= 600 then
    raise exception 'guests_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger guests_limit before insert on public.guests
for each row execute function private.guests_limit();
