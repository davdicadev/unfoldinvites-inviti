-- La lista invitati (link personali, promemoria, esportazione) è del Complete: lo controlla anche il
-- database, non solo l'app. Le righe già presenti restano dove sono.
create function private.guests_complete_only() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.invitations where id = new.invitation_id and tier = 'complete') then
    raise exception 'guests_complete_only' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.guests_complete_only() from public, anon, authenticated;

create trigger guests_complete_only before insert on public.guests
for each row execute function private.guests_complete_only();
