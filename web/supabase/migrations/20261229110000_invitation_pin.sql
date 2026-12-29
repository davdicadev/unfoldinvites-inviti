-- PIN dell'invito (facoltativo). Il PIN non si salva: si ricava da un segreto dell'app e da questo
-- numero, che cresce a ogni "Cambia PIN". Null = nessun PIN. pin_hash non serve più.
alter table public.invitations add column pin_version integer check (pin_version between 1 and 100000);
alter table public.invitations drop column pin_hash;
grant update (pin_version) on public.invitations to authenticated;

-- L'ultimo numero usato resta anche spegnendo il PIN: riaccendendolo non torna quello di prima.
alter table public.invitations add column pin_last integer not null default 0;
create function private.next_pin_version() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.pin_version is not null and new.pin_version is distinct from old.pin_version then
    new.pin_last := old.pin_last + 1;
    new.pin_version := new.pin_last;
  end if;
  return new;
end;
$$;
create trigger invitations_pin before update of pin_version on public.invitations
for each row execute function private.next_pin_version();
