-- Unfold non ha password: si entra solo con il codice via email. Supabase Auth però le accetta
-- comunque da chi lo chiama direttamente con la chiave pubblica. Qui non si salvano mai, così
-- nessuno può lasciare una password sull'account di un altro.
create function private.drop_password() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.encrypted_password := null;
  return new;
end;
$$;
revoke execute on function private.drop_password() from public, anon, authenticated;

create trigger no_password before insert or update of encrypted_password on auth.users
  for each row when (new.encrypted_password is not null) execute function private.drop_password();

update auth.users set encrypted_password = null where encrypted_password is not null;

-- RLS anche sulle tabelle interne (le usano solo funzioni del proprietario): nessuna regola, nessun accesso.
alter table private.gift_code_attempts enable row level security;
alter table private.published_slugs enable row level security;
alter table private.ai_attempts enable row level security;
