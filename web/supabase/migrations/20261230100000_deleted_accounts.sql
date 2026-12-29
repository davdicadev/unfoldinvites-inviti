-- Storico degli account eliminati (test del titolare, 29/12/2026). Chi elimina l'account ha diritto a
-- sparire: niente email, nomi o identificativi, solo quando è successo e com'era l'account.
create table public.deleted_accounts (
  id uuid primary key default gen_random_uuid(),
  deleted_at timestamptz not null default now(),
  registered_at timestamptz,
  invitations integer not null default 0 check (invitations >= 0),
  published integer not null default 0 check (published >= 0)
);
alter table public.deleted_accounts enable row level security;
revoke all on public.deleted_accounts from anon, authenticated;
grant select on public.deleted_accounts to authenticated;
create policy deleted_accounts_admin on public.deleted_accounts for select to authenticated using ((select private.is_admin()));

-- Il registro dice anche se l'invito cancellato era online.
create or replace function public.delete_invitation(p_invitation uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_published boolean;
begin
  if not private.can_delete_invitation(p_invitation) then
    raise exception 'delete_not_allowed' using errcode = '42501';
  end if;
  select published_at is not null into v_published from public.invitations where id = p_invitation;
  -- L'indirizzo già usato resta occupato (private.published_slugs): nessun altro può prenderlo.
  delete from public.invitations where id = p_invitation;
  perform private.log_action('invitation.delete', 'invitations', p_invitation::text, jsonb_build_object('published', coalesce(v_published, false)));
end;
$$;

create or replace function public.delete_account() returns void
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
  -- Gli inviti sono già stati cancellati uno per uno: si contano dal registro.
  insert into public.deleted_accounts (registered_at, invitations, published)
    select u.created_at,
      (select count(*) from public.audit_log l where l.actor_id = v_uid and l.action = 'invitation.delete'),
      (select count(*) from public.audit_log l where l.actor_id = v_uid and l.action = 'invitation.delete' and (l.details ->> 'published')::boolean)
    from auth.users u where u.id = v_uid;
  delete from public.reviews where user_id = v_uid;
  delete from auth.users where id = v_uid;
  insert into public.audit_log (action, target_table) values ('account.delete', 'profiles');
end;
$$;
