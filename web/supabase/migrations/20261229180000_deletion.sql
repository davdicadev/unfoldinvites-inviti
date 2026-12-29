-- Cancellazione di un invito e dell'account, fatta da chi li possiede (diritto alla cancellazione, GDPR).
-- I file (foto, pagine online) e le risposte su D1 li cancella prima l'app: qui le righe.

-- Un codice usato resta usato anche quando chi l'ha usato cancella l'account.
alter table public.gift_codes drop constraint gift_codes_check, add constraint gift_codes_check check (used_by is null or used_at is not null);

-- Il registro resta in sola aggiunta: niente collegamento all'account, così cancellarlo non lo modifica.
-- Dopo la cancellazione resta un identificativo che non porta più a nessuna persona.
alter table public.audit_log drop constraint audit_log_actor_id_fkey;

create function private.can_delete_invitation(p_invitation uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.invitations i
    where i.id = p_invitation and i.parent_invitation_id is null
      and ((i.studio_id is null and i.owner_id = auth.uid())
        or (i.studio_id is not null and coalesce(private.studio_role(i.studio_id) = 'owner', false)))
  );
$$;

-- L'invito e i prodotti inclusi, con tutti gli indirizzi avuti online e le foto caricate.
create function public.invitation_files(p_invitation uuid) returns table (id uuid, slugs text[], photos text[])
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.can_delete_invitation(p_invitation) then
    raise exception 'delete_not_allowed' using errcode = '42501';
  end if;
  return query
    select i.id,
      coalesce((select array_agg(s.slug) from private.published_slugs s where s.invitation_id = i.id), '{}')::text[],
      coalesce((select array_agg(o.name) from storage.objects o where o.bucket_id = 'invitation-photos' and split_part(o.name, '/', 2) = i.id::text), '{}')::text[]
    from public.invitations i where i.id = p_invitation or i.parent_invitation_id = p_invitation;
end;
$$;

create function public.delete_invitation(p_invitation uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.can_delete_invitation(p_invitation) then
    raise exception 'delete_not_allowed' using errcode = '42501';
  end if;
  -- L'indirizzo già usato resta occupato (private.published_slugs): nessun altro può prenderlo.
  delete from public.invitations where id = p_invitation;
  perform private.log_action('invitation.delete', 'invitations', p_invitation::text, '{}');
end;
$$;

-- L'account si cancella quando non ha più inviti. Titolari di studio e admin passano dall'assistenza.
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and role = 'admin')
     or exists (select 1 from public.studio_members where user_id = v_uid and role = 'owner') then
    raise exception 'account_studio' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.invitations where owner_id = v_uid and studio_id is null) then
    raise exception 'account_invitations' using errcode = 'P0001';
  end if;
  delete from public.reviews where user_id = v_uid;
  delete from auth.users where id = v_uid;
  insert into public.audit_log (action, target_table) values ('account.delete', 'profiles');
end;
$$;

revoke execute on function private.can_delete_invitation(uuid) from public, anon;
revoke execute on function public.invitation_files(uuid), public.delete_invitation(uuid), public.delete_account() from public, anon;
grant execute on function public.invitation_files(uuid), public.delete_invitation(uuid), public.delete_account() to authenticated;
