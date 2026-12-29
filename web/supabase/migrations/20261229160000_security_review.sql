-- Revisione di sicurezza di fine Fase 5.

-- 1. Un indirizzo già andato online resta di quell'invito per sempre: i link mandati agli ospiti
--    (e i redirect dai vecchi indirizzi) non devono mai aprire l'invito di un'altra coppia.
create table private.published_slugs (
  slug text primary key,
  invitation_id uuid not null, -- senza foreign key: resta occupato anche se l'invito si cancella
  created_at timestamptz not null default now()
);
insert into private.published_slugs (slug, invitation_id)
  select published_slug, id from public.invitations where published_slug is not null
  on conflict do nothing;

create or replace function private.keep_published_slug() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.published_slug is not null and new.published_slug is distinct from old.published_slug then
    insert into private.published_slugs (slug, invitation_id) values (new.published_slug, new.id) on conflict (slug) do nothing;
  end if;
  return null;
end;
$$;
create trigger invitations_keep_slug after update of published_slug on public.invitations
  for each row execute function private.keep_published_slug();

create or replace function private.slug_status(p_slug text, p_invitation uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when p_slug is null or p_slug !~ '^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$' or p_slug like '%--%' then 'invalid'
    when exists (select 1 from public.reserved_slugs r where r.slug = p_slug) then 'reserved'
    when exists (select 1 from public.invitations i where i.slug = p_slug and i.id = p_invitation) then 'current'
    when exists (select 1 from public.invitations i where i.slug = p_slug) then 'taken'
    when exists (select 1 from private.published_slugs s where s.slug = p_slug and s.invitation_id <> p_invitation) then 'taken'
    else 'available'
  end;
$$;

create or replace function private.reject_reserved_slug() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.slug is not null and exists (select 1 from public.reserved_slugs r where r.slug = new.slug) then
    raise exception 'slug_reserved' using errcode = '23514';
  end if;
  if new.slug like '%--%' then
    raise exception 'slug_invalid' using errcode = '23514';
  end if;
  if exists (select 1 from private.published_slugs s where s.slug = new.slug and s.invitation_id <> new.id) then
    raise exception 'slug_taken' using errcode = '23505';
  end if;
  return new;
end;
$$;

-- 2. Tetti per persona, non solo per invito: chi crea bozze a raffica non deve far salire i costi.
create or replace function private.invitations_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.studio_id is null and new.parent_invitation_id is null
     and (select count(*) from public.invitations i where i.owner_id = new.owner_id and i.parent_invitation_id is null) >= 20 then
    raise exception 'invitations_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger invitations_limit before insert on public.invitations
  for each row execute function private.invitations_limit();

create table private.ai_attempts (
  day date not null,
  user_id uuid not null, -- lo zero è il totale di tutti
  attempts integer not null default 0,
  primary key (day, user_id)
);

-- Ogni chiamata all'assistente o alla traduzione si conta PRIMA di farla (anche se poi non riesce):
-- 60 al giorno per persona, 1000 al giorno in tutto. I limiti per invito restano com'erano.
create function public.claim_ai_attempt() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_used integer;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  insert into private.ai_attempts as a (day, user_id, attempts) values (v_day, auth.uid(), 1)
    on conflict (day, user_id) do update set attempts = a.attempts + 1 where a.attempts < 60
    returning attempts into v_used;
  if v_used is null then
    raise exception 'ai_daily_limit' using errcode = 'P0001';
  end if;
  v_used := null;
  insert into private.ai_attempts as a (day, user_id, attempts) values (v_day, '00000000-0000-0000-0000-000000000000', 1)
    on conflict (day, user_id) do update set attempts = a.attempts + 1 where a.attempts < 1000
    returning attempts into v_used;
  if v_used is null then
    raise exception 'ai_daily_limit' using errcode = 'P0001';
  end if;
end;
$$;
revoke execute on function public.claim_ai_attempt() from public, anon;
grant execute on function public.claim_ai_attempt() to authenticated;

-- 3. Foto: il tetto per invito vale anche per chi scrive allo storage senza passare dall'app.
create or replace function private.photo_room(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < 80 from storage.objects o
  where o.bucket_id = 'invitation-photos' and split_part(o.name, '/', 2) = split_part(p_name, '/', 2)
    and split_part(o.name, '/', 1) = split_part(p_name, '/', 1);
$$;
revoke execute on function private.photo_room(text) from public;
grant execute on function private.photo_room(text) to authenticated;
create policy invitation_photos_room on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'invitation-photos' or (select private.photo_room(name)));

-- 4. Contenuti: un limite anche nel database (l'app si ferma a 200 KB).
alter table public.invitations add constraint invitations_content_size check (pg_column_size(content) <= 400000);

-- 5. Funzioni interne: nessuno le chiama da fuori.
revoke execute on function
  private.assert_can_upgrade(uuid), private.upgrade_code_status(uuid, text, boolean), private.guests_limit(),
  private.reject_reserved_slug(), private.new_gift_code(), private.next_pin_version(), private.snapshot_publication(),
  private.keep_published_slug(), private.invitations_limit(), private.photo_invitation(text)
  from public;
grant execute on function private.photo_invitation(text) to authenticated;

-- 6. La lista invitati si cancella come le risposte: 90 giorni dopo la festa
--    (event_date è il grande giorno; dopo ce ne può essere uno solo).
create extension if not exists pg_cron;
select cron.schedule('guests-retention', '41 3 * * *', $$
  delete from public.guests g using public.invitations i
  where i.id = g.invitation_id and i.event_date < current_date - 91;
$$);
select cron.schedule('ai-attempts-cleanup', '46 3 * * *', $$delete from private.ai_attempts where day < current_date - 7$$);
