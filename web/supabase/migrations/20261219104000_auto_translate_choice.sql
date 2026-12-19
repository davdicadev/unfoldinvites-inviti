-- Scelta degli sposi, prima dell'acquisto: "traducete voi l'invito in inglese dopo l'acquisto".
-- Sta con il contatore delle traduzioni (non in invitations, per non toccare updated_at
-- che l'editor usa contro le sovrascritture). Si cambia solo con la funzione qui sotto.
alter table public.invitation_translations add column wanted boolean not null default false;

create function public.set_auto_translate(p_invitation uuid, p_wanted boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.can_edit_invitation(p_invitation) then
    raise exception 'translation_not_allowed' using errcode = '42501';
  end if;
  insert into public.invitation_translations as t (invitation_id, wanted)
  values (p_invitation, p_wanted)
  on conflict (invitation_id) do update set wanted = excluded.wanted, updated_at = now();
  return p_wanted;
end;
$$;

revoke all on function public.set_auto_translate(uuid, boolean) from public, anon;
grant execute on function public.set_auto_translate(uuid, boolean) to authenticated;
