-- Fase 6 · Unfold Pro: marchio dello studio, approvazione con link senza account, inviti partner
-- con il loro registro, collaboratori, codice partner, richieste degli studi nel backoffice.

-- ---------------------------------------------------------------------------
-- Colonne
-- ---------------------------------------------------------------------------
alter table public.studios
  add column website text check (website ~ '^https://[^[:space:]"''<>]{3,200}$');
grant insert (website), update (website) on public.studios to authenticated;
create unique index studios_one_per_creator on public.studios (created_by) where created_by is not null;

alter table public.invitations
  add column replies_to text not null default 'both' check (replies_to in ('both', 'studio')),
  add column show_brand boolean not null default true;
grant insert (replies_to, show_brand), update (replies_to, show_brand) on public.invitations to authenticated;

-- Il link non si salva: l'app lo ricava da un segreto e dall'id. Qui solo l'impronta.
alter table public.invitation_access
  add column sent_at timestamptz,
  add column sent_by uuid references auth.users (id) on delete set null,
  add column opened_count integer not null default 0,
  add column last_opened_at timestamptz,
  add column notified_at timestamptz;
update public.invitation_access set email = lower(email::text);
-- Gli sposi si collegano solo con studio_set_couple, che normalizza l'email.
revoke insert, update on public.invitation_access from authenticated;
-- Impronta di ciò che gli sposi hanno approvato: dice se l'invito è cambiato dopo.
alter table public.approvals add column content_hash text;
create function private.content_hash(p_template text, p_content jsonb) returns text
language sql immutable set search_path = '' as $$ select md5(p_template || p_content::text) $$;
revoke execute on function private.content_hash(text, jsonb) from public;
create index invitation_access_email_idx on public.invitation_access (email);

alter table public.email_log drop constraint email_log_kind_check;
alter table public.email_log add constraint email_log_kind_check check (kind in ('preview', 'review', 'team'));

alter table public.gift_codes add column studio_id uuid references public.studios (id) on delete set null;
create index gift_codes_studio_idx on public.gift_codes (studio_id) where studio_id is not null;
create policy gift_codes_studio on public.gift_codes for select to authenticated
  using (studio_id is not null and (select private.is_studio_member(studio_id)));

-- Registro degli inviti partner: ogni aggiunta e ogni uso.
create table public.studio_credits (
  id bigint generated always as identity primary key,
  studio_id uuid not null references public.studios (id) on delete cascade,
  delta integer not null check (delta <> 0),
  reason text not null check (reason in ('admin', 'referral', 'publish', 'code')),
  invitation_id uuid references public.invitations (id) on delete set null,
  created_at timestamptz not null default now()
);
create index studio_credits_studio_idx on public.studio_credits (studio_id, created_at desc);
alter table public.studio_credits enable row level security;
revoke all on public.studio_credits from anon, authenticated;
grant select on public.studio_credits to authenticated;
create policy studio_credits_select on public.studio_credits for select to authenticated
  using ((select private.is_studio_member(studio_id)) or (select private.is_admin()));
insert into public.studio_credits (studio_id, delta, reason) select id, partner_credits, 'admin' from public.studios where partner_credits > 0;

-- Collaboratori invitati per email: entrano nello studio al primo accesso con quell'indirizzo.
create table public.studio_invites (
  studio_id uuid not null references public.studios (id) on delete cascade,
  email extensions.citext not null check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  role public.studio_member_role not null check (role <> 'owner'),
  created_at timestamptz not null default now(),
  primary key (studio_id, email)
);
create index studio_invites_email_idx on public.studio_invites (email);
alter table public.studio_invites enable row level security;
revoke all on public.studio_invites from anon, authenticated;
grant select, delete on public.studio_invites to authenticated;
create policy studio_invites_select on public.studio_invites for select to authenticated using ((select private.is_studio_member(studio_id)));
create policy studio_invites_delete on public.studio_invites for delete to authenticated using ((select private.studio_role(studio_id)) = 'owner');
-- I membri si aggiungono solo accettando l'invito, non scrivendo l'id di un'altra persona.
drop policy studio_members_insert on public.studio_members;
revoke insert on public.studio_members from authenticated;

-- ---------------------------------------------------------------------------
-- Autorizzazioni
-- ---------------------------------------------------------------------------
-- Uno studio sospeso legge ma non lavora più.
create or replace function private.can_edit_studio_work(p_studio uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.studio_role(p_studio) in ('owner', 'editor'), false) -- mai null: "not null" non blocca nulla
     and exists (select 1 from public.studios s where s.id = p_studio and s.status <> 'suspended');
$$;

-- Gli sposi collegati si riconoscono dall'email con cui entrano (verificata dal codice OTP).
create or replace function private.can_read_invitation(p_invitation uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.invitations i
    where i.id = p_invitation and (
      i.owner_id = auth.uid()
      or (i.studio_id is not null and private.is_studio_member(i.studio_id))
      or exists (select 1 from public.invitation_access a where a.invitation_id = i.id and (a.user_id = auth.uid() or a.email = private.my_email()))
    )
  );
$$;

create or replace function private.can_edit_invitation(p_invitation uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.invitations i
    where i.id = p_invitation and i.status <> 'archived' and (
      i.owner_id = auth.uid()
      or (i.studio_id is not null and private.can_edit_studio_work(i.studio_id))
      or exists (select 1 from public.invitation_access a where a.invitation_id = i.id and a.mode = 'edit' and (a.user_id = auth.uid() or a.email = private.my_email()))
    )
  );
$$;

/* Chi può vedere lista e risposte degli ospiti, e come. Mai l'admin. Con "Solo a voi" gli sposi no. */
create function public.guest_access(p_invitation uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when auth.uid() is null then null
    when i.owner_id = auth.uid() then 'owner'
    when i.studio_id is not null and private.can_edit_studio_work(i.studio_id) then 'studio'
    when i.studio_id is not null and private.is_studio_member(i.studio_id) then 'studio_view'
    when i.replies_to = 'both' then (
      select case when a.mode = 'edit' then 'couple' else 'couple_view' end from public.invitation_access a
      where a.invitation_id = i.id and (a.user_id = auth.uid() or a.email = private.my_email()) order by a.mode desc limit 1)
  end
  from public.invitations i where i.id = p_invitation;
$$;
revoke execute on function public.guest_access(uuid) from public, anon;
grant execute on function public.guest_access(uuid) to authenticated;

/* Che ruolo ha chi chiama su un invito e, se è di uno studio, il marchio da mostrare. L'admin serve per ripubblicare. */
create function public.invitation_context(p_invitation uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'role', case
      when i.owner_id = auth.uid() then 'owner'
      when i.studio_id is not null and private.can_edit_studio_work(i.studio_id) then 'studio'
      when i.studio_id is not null and private.is_studio_member(i.studio_id) then 'studio_view'
      when private.can_edit_invitation(i.id) then 'couple'
      when private.can_read_invitation(i.id) then 'couple_view'
      else 'admin' end,
    'studio', case when s.id is null then null else jsonb_build_object('id', s.id, 'name', s.name, 'email', s.contact_email, 'signature', s.signature, 'logo', s.logo_path, 'website', s.website) end,
    'showBrand', i.show_brand, 'repliesTo', i.replies_to, 'notify', i.notify_replies,
    'changed', coalesce((select ap.content_hash <> private.content_hash(i.template_id, i.content) from public.approvals ap where ap.invitation_id = i.id order by ap.approved_at desc limit 1), false),
    'couple', (select a.email from public.invitation_access a where a.invitation_id = i.id limit 1))
  from public.invitations i left join public.studios s on s.id = i.studio_id
  where i.id = p_invitation and (private.can_read_invitation(i.id) or private.is_admin());
$$;
revoke execute on function public.invitation_context(uuid) from public, anon;
grant execute on function public.invitation_context(uuid) to authenticated;

drop policy guests_select on public.guests;
drop policy guests_insert on public.guests;
drop policy guests_update on public.guests;
drop policy guests_delete on public.guests;
create policy guests_select on public.guests for select to authenticated using ((select public.guest_access(invitation_id)) is not null);
create policy guests_insert on public.guests for insert to authenticated with check ((select public.guest_access(invitation_id)) in ('owner', 'studio', 'couple'));
create policy guests_update on public.guests for update to authenticated
  using ((select public.guest_access(invitation_id)) in ('owner', 'studio', 'couple'))
  with check ((select public.guest_access(invitation_id)) in ('owner', 'studio', 'couple'));
create policy guests_delete on public.guests for delete to authenticated using ((select public.guest_access(invitation_id)) in ('owner', 'studio', 'couple'));

-- Marchio, destinatari delle risposte e avvisi di un invito dello studio li decide lo studio, non gli sposi.
create function private.guard_studio_choices() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.studio_id is not null and (new.replies_to, new.show_brand, new.notify_replies, new.tier) is distinct from (old.replies_to, old.show_brand, old.notify_replies, old.tier)
     and auth.uid() is not null and not private.can_edit_studio_work(old.studio_id) then
    raise exception 'studio_only' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger invitations_guard_studio before update on public.invitations for each row execute function private.guard_studio_choices();

create or replace function private.invitations_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.studio_id is null and new.parent_invitation_id is null
     and (select count(*) from public.invitations i where i.owner_id = new.owner_id and i.parent_invitation_id is null) >= 20 then
    raise exception 'invitations_limit' using errcode = 'P0001';
  end if;
  if new.studio_id is not null and (select count(*) from public.invitations i where i.studio_id = new.studio_id and i.status in ('draft', 'in_review')) >= 100 then
    raise exception 'invitations_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lo studio: sposi collegati, invio per l'approvazione, pubblicazione
-- ---------------------------------------------------------------------------
create function private.require_studio_work(p_invitation uuid) returns public.invitations
language plpgsql security definer set search_path = '' as $$
declare
  v public.invitations;
begin
  select * into v from public.invitations where id = p_invitation for update;
  if v.id is null or v.studio_id is null or v.status = 'archived' or not private.can_edit_studio_work(v.studio_id) then
    raise exception 'studio_not_allowed' using errcode = '42501';
  end if;
  return v;
end;
$$;

-- Una sola email per invito. Cambiarla annulla il link già mandato.
create function public.studio_set_couple(p_invitation uuid, p_email text, p_mode public.access_mode) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_email text := lower(trim(p_email)); -- minuscolo: con search_path vuoto citext si confronta come testo
begin
  perform private.require_studio_work(p_invitation);
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or char_length(v_email) > 254 then
    raise exception 'email_invalid' using errcode = '22023';
  end if;
  delete from public.invitation_access where invitation_id = p_invitation and email <> v_email;
  insert into public.invitation_access (invitation_id, email, mode) values (p_invitation, v_email, p_mode)
    on conflict (invitation_id, email) do update set mode = excluded.mode
    returning id into v_id;
  return v_id;
end;
$$;

-- "Invia agli sposi" e "Ricorda agli sposi". p_again: nuova approvazione dopo delle modifiche.
create function public.studio_send_review(p_access uuid, p_token_hash text, p_again boolean) returns table (email text, mode public.access_mode)
language plpgsql security definer set search_path = '' as $$
declare
  v_access public.invitation_access;
  v_inv public.invitations;
begin
  select * into v_access from public.invitation_access where id = p_access for update;
  v_inv := private.require_studio_work(v_access.invitation_id);
  if not exists (select 1 from public.studios s where s.id = v_inv.studio_id and s.status = 'partner') then
    raise exception 'studio_not_partner' using errcode = 'P0001';
  end if;
  if p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'token_invalid' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('email_review:' || auth.uid()::text, 0));
  if (select count(*) from public.email_log where kind = 'review' and invitation_id = v_inv.id and created_at > now() - interval '1 day') >= 5
     or (select count(*) from public.email_log where kind = 'review' and user_id = auth.uid() and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'email_limit' using errcode = 'P0001';
  end if;
  insert into public.email_log (user_id, kind, invitation_id) values (auth.uid(), 'review', v_inv.id);
  update public.invitation_access a
    set token_hash = p_token_hash, token_expires_at = now() + interval '30 days', sent_at = now(), sent_by = auth.uid(),
        token_used_at = case when p_again then null else a.token_used_at end
    where a.id = p_access;
  update public.invitations set status = 'in_review' where id = v_inv.id and status = 'draft';
  return query select v_access.email::text, v_access.mode;
end;
$$;

create function private.move_credits(p_studio uuid, p_delta integer, p_reason text, p_invitation uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.studios set partner_credits = partner_credits + p_delta where id = p_studio and partner_credits + p_delta >= 0;
  if not found then
    raise exception 'no_credits' using errcode = 'P0001';
  end if;
  insert into public.studio_credits (studio_id, delta, reason, invitation_id) values (p_studio, p_delta, p_reason, p_invitation);
end;
$$;

-- Prima pubblicazione di un invito dello studio: serve l'approvazione degli sposi e un invito partner.
create function public.studio_unlock(p_invitation uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.invitations := private.require_studio_work(p_invitation);
begin
  if v.unlocked_at is not null then return; end if;
  if not exists (select 1 from public.studios s where s.id = v.studio_id and s.status = 'partner') then
    raise exception 'studio_not_partner' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.invitation_access a where a.invitation_id = v.id and a.token_used_at is not null) then
    raise exception 'not_approved' using errcode = 'P0001';
  end if;
  perform private.move_credits(v.studio_id, -1, 'publish', v.id);
  update public.invitations set unlocked_at = now() where id = v.id;
  perform private.log_action('invitation.partner_credit', 'invitations', v.id::text, jsonb_build_object('studio', v.studio_id));
end;
$$;

-- Un invito dello studio lo pubblica lo studio, anche se gli sposi possono modificarlo.
create or replace function public.mark_published(p_invitation uuid, p_slug text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_inv public.invitations;
begin
  select * into v_inv from public.invitations where id = p_invitation for update;
  if v_inv.id is null or not private.can_edit_invitation(p_invitation)
     or (v_inv.studio_id is not null and not private.can_edit_studio_work(v_inv.studio_id)) then
    raise exception 'publish_not_allowed' using errcode = '42501';
  end if;
  if v_inv.unlocked_at is null then
    raise exception 'publish_locked' using errcode = 'P0001';
  end if;
  if v_inv.slug is null or v_inv.slug <> p_slug then
    raise exception 'publish_slug_changed' using errcode = 'P0001';
  end if;
  update public.invitations
    set status = 'published',
        published_at = coalesce(published_at, now()),
        expires_at = case when event_date is null then null else (event_date + interval '12 months')::timestamptz end,
        published_slug = p_slug,
        publish_count = publish_count + 1
    where id = p_invitation;
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
    values (auth.uid(), 'invitation.publish', 'invitations', p_invitation::text, jsonb_build_object('slug', p_slug));
  return now();
end;
$$;

-- Un invito partner trasformato in codice regalo per una coppia che fa da sola (decisione del 26/12/2026).
create function public.studio_create_code(p_studio uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
begin
  if private.studio_role(p_studio) is distinct from 'owner' or not exists (select 1 from public.studios s where s.id = p_studio and s.status = 'partner') then
    raise exception 'studio_not_allowed' using errcode = '42501';
  end if;
  perform private.move_credits(p_studio, -1, 'code', null);
  loop
    v_code := private.new_gift_code();
    begin
      insert into public.gift_codes (code, tier, source, studio_id, expires_at) values (v_code, 'complete', 'partner', p_studio, now() + interval '12 months');
      exit;
    exception when unique_violation then null;
    end;
  end loop;
  perform private.log_action('gift_code.partner', 'studios', p_studio::text, '{}');
  return v_code;
end;
$$;

-- ---------------------------------------------------------------------------
-- Approvazione: gli sposi aprono il link senza account. Il segreto è il codice nel link.
-- ---------------------------------------------------------------------------
create function private.review_access(p_token text) returns public.invitation_access
language sql stable security definer set search_path = '' as $$
  select a from public.invitation_access a
  join public.invitations i on i.id = a.invitation_id
  where a.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') and a.token_expires_at > now() and i.status <> 'archived';
$$;

create function public.review_open(p_token text, p_count boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  a public.invitation_access;
begin
  if p_token is null or char_length(p_token) not between 20 and 80 then return null; end if;
  a := private.review_access(p_token);
  if a.id is null then return null; end if;
  if p_count then
    update public.invitation_access set opened_count = opened_count + 1, last_opened_at = now() where id = a.id;
  end if;
  return (
    select jsonb_build_object(
      'invitation', i.id, 'template', i.template_id, 'content', i.content || jsonb_build_object('tier', i.tier), 'mode', a.mode, 'approvedAt', a.token_used_at,
      'publishedSlug', i.published_slug, 'brand', i.show_brand,
      'studio', jsonb_build_object('name', s.name, 'signature', s.signature, 'logo', s.logo_path, 'website', s.website),
      'planner', (select p.display_name from public.profiles p where p.id = coalesce(a.sent_by, a.created_by)),
      'comments', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'section', c.section_ref, 'body', c.body, 'author', c.author_name, 'status', c.status) order by c.created_at)
                            from public.review_comments c where c.invitation_id = i.id), '[]'::jsonb))
    from public.invitations i join public.studios s on s.id = i.studio_id where i.id = a.invitation_id
  );
end;
$$;

-- Restituisce a chi scrivere, se è il momento di avvisare lo studio (al massimo una volta l'ora).
create function public.review_comment(p_token text, p_section text, p_body text, p_author text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  a public.invitation_access := private.review_access(p_token);
begin
  if a.id is null then
    raise exception 'review_unknown' using errcode = '42501';
  end if;
  select * into a from public.invitation_access where id = a.id for update;
  if a.token_used_at is not null then
    raise exception 'review_closed' using errcode = 'P0001';
  end if;
  if (select count(*) from public.review_comments where invitation_id = a.invitation_id) >= 200
     or (select count(*) from public.review_comments where invitation_id = a.invitation_id and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'review_limit' using errcode = 'P0001';
  end if;
  insert into public.review_comments (invitation_id, section_ref, body, author_name)
    values (a.invitation_id, left(trim(p_section), 120), left(trim(p_body), 2000), left(nullif(trim(p_author), ''), 120));
  if a.notified_at is not null and a.notified_at > now() - interval '1 hour' then return null; end if;
  update public.invitation_access set notified_at = now() where id = a.id;
  return (select s.contact_email::text from public.studios s join public.invitations i on i.studio_id = s.id where i.id = a.invitation_id);
end;
$$;

create function public.review_approve(p_token text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  a public.invitation_access := private.review_access(p_token);
begin
  if a.id is null then
    raise exception 'review_unknown' using errcode = '42501';
  end if;
  select * into a from public.invitation_access where id = a.id for update;
  if a.token_used_at is not null then return null; end if; -- già approvato: l'approvazione vale una volta
  update public.invitation_access set token_used_at = now() where id = a.id;
  insert into public.approvals (invitation_id, access_id, approved_by_email, content_hash)
    select a.invitation_id, a.id, a.email, private.content_hash(i.template_id, i.content) from public.invitations i where i.id = a.invitation_id;
  return (select s.contact_email::text from public.studios s join public.invitations i on i.studio_id = s.id where i.id = a.invitation_id);
end;
$$;

-- Le foto dell'invito per chi apre il link: il codice arriva nell'intestazione della richiesta.
create function private.review_invitation() returns uuid
language sql stable security definer set search_path = '' as $$
  select (private.review_access(nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-review-token')).invitation_id;
$$;
grant usage on schema private to anon;
create policy invitation_photos_review on storage.objects for select to anon, authenticated
  using (bucket_id = 'invitation-photos' and private.photo_invitation(name) = (select private.review_invitation()));

-- Gli inviti che uno studio ha preparato per chi è entrato.
create function public.my_studio_invitations() returns table (invitation_id uuid, access_id uuid, mode public.access_mode, studio text, sent boolean, approved boolean, replies boolean)
language sql stable security definer set search_path = '' as $$
  select i.id, a.id, a.mode, s.name, a.token_hash is not null and a.token_expires_at > now(), a.token_used_at is not null, i.replies_to = 'both'
  from public.invitation_access a join public.invitations i on i.id = a.invitation_id join public.studios s on s.id = i.studio_id
  where (a.email = private.my_email() or a.user_id = auth.uid()) and (a.sent_at is not null or a.mode = 'edit') and i.status <> 'archived'
  order by i.created_at desc;
$$;

-- ---------------------------------------------------------------------------
-- Collaboratori
-- ---------------------------------------------------------------------------
create function public.studio_invite(p_studio uuid, p_email text, p_role public.studio_member_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.studio_role(p_studio) is distinct from 'owner' or p_role = 'owner' then
    raise exception 'studio_not_allowed' using errcode = '42501';
  end if;
  if exists (select 1 from public.studio_members m join auth.users u on u.id = m.user_id where m.studio_id = p_studio and lower(u.email) = lower(trim(p_email))) then
    raise exception 'already_member' using errcode = 'P0001';
  end if;
  if (select count(*) from public.studio_invites where studio_id = p_studio) + (select count(*) from public.studio_members where studio_id = p_studio) >= 20
     or (select count(*) from public.email_log where user_id = auth.uid() and kind = 'team' and created_at > now() - interval '1 day') >= 20 then
    raise exception 'team_limit' using errcode = 'P0001';
  end if;
  insert into public.studio_invites (studio_id, email, role) values (p_studio, lower(trim(p_email)), p_role) on conflict (studio_id, email) do update set role = excluded.role;
  insert into public.email_log (user_id, kind) values (auth.uid(), 'team');
end;
$$;

create function public.accept_studio_invites() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
  v_email text := lower(private.my_email()::text);
begin
  if v_email is null then return 0; end if;
  insert into public.studio_members (studio_id, user_id, role)
    select studio_id, auth.uid(), role from public.studio_invites where email = v_email on conflict do nothing;
  get diagnostics v_count = row_count;
  delete from public.studio_invites where email = v_email;
  if v_count > 0 then
    update public.profiles set role = 'collaborator' where id = auth.uid() and role = 'couple';
  end if;
  return v_count;
end;
$$;

create function public.studio_team(p_studio uuid) returns table (user_id uuid, name text, email text, role public.studio_member_role)
language sql stable security definer set search_path = '' as $$
  select m.user_id, p.display_name, u.email::text, m.role
  from public.studio_members m join auth.users u on u.id = m.user_id join public.profiles p on p.id = m.user_id
  where m.studio_id = p_studio and private.is_studio_member(p_studio)
  order by m.role, m.created_at;
$$;

-- ---------------------------------------------------------------------------
-- Codice partner: ogni coppia che si iscrive e conferma con il codice vale un invito in più, una volta.
-- ---------------------------------------------------------------------------
create function private.partner_referral() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_studio uuid;
begin
  if new.confirmed_at is null or new.referred_by is null then return null; end if;
  select s.id into v_studio from public.studios s where s.partner_code = upper(new.referred_by) and s.status = 'partner'
    and lower(s.contact_email::text) <> lower(new.email::text)
    and not exists (select 1 from public.studio_members m join auth.users u on u.id = m.user_id where m.studio_id = s.id and lower(u.email) = lower(new.email::text));
  if v_studio is null then return null; end if;
  insert into public.referrals (referrer_studio_id, referred_email, code, status) values (v_studio, new.email, upper(new.referred_by), 'rewarded')
    on conflict (code, referred_email) do nothing;
  if found then perform private.move_credits(v_studio, 1, 'referral', null); end if;
  return null;
end;
$$;
create trigger waitlist_partner_referral after insert or update of confirmed_at, referred_by on public.waitlist_entries
  for each row execute function private.partner_referral();

-- Le email delle coppie arrivate con il codice restano all'admin: allo studio basta il numero (registro degli inviti partner).
drop policy referrals_select on public.referrals;
create policy referrals_select on public.referrals for select to authenticated
  using (referrer_user_id = (select auth.uid()) or (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Logo dello studio (compare negli inviti, quindi è pubblico). Cartella: <studio>/<uuid>.webp
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('studio-logos', 'studio-logos', true, 307200, array['image/webp']) on conflict (id) do nothing;
create function private.logo_studio(p_name text) returns uuid
language sql immutable set search_path = '' as $$
  select case when p_name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$' then split_part(p_name, '/', 1)::uuid end;
$$;
create policy studio_logos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'studio-logos' and (select private.studio_role(private.logo_studio(name))) = 'owner');
create policy studio_logos_select on storage.objects for select to authenticated
  using (bucket_id = 'studio-logos' and (select private.studio_role(private.logo_studio(name))) = 'owner');
create policy studio_logos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'studio-logos' and (select private.studio_role(private.logo_studio(name))) = 'owner');
alter table public.studios add constraint studios_logo_own check (logo_path is null or private.logo_studio(logo_path) = id) not valid;

-- ---------------------------------------------------------------------------
-- Backoffice: richieste dei planner e inviti partner
-- ---------------------------------------------------------------------------
create function public.admin_studios() returns table (id uuid, name text, contact_email text, owner text, zone text, weddings_per_year text, website text, status public.studio_status,
  partner_code text, credits integer, granted bigint, invitations bigint, online bigint, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return query
  select s.id, s.name, s.contact_email::text, (select p.display_name from public.profiles p where p.id = s.created_by), s.zone, s.weddings_per_year, s.website, s.status, s.partner_code, s.partner_credits,
    coalesce((select sum(c.delta) from public.studio_credits c where c.studio_id = s.id and c.delta > 0), 0),
    (select count(*) from public.invitations i where i.studio_id = s.id),
    (select count(*) from public.invitations i where i.studio_id = s.id and i.published_slug is not null), s.created_at
  from public.studios s order by s.status = 'pending' desc, s.created_at desc limit 500;
end;
$$;

create function public.admin_approve_studio(p_studio uuid, p_credits integer, p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := upper(trim(p_code));
  v_email text;
begin
  perform private.require_admin();
  if p_credits not between 0 and 100 or v_code !~ '^[A-Z0-9]{4,20}$' then
    raise exception 'studio_invalid' using errcode = '22023';
  end if;
  -- Lo stesso codice finisce in ?ref=: non deve coincidere con quello di una coppia.
  if exists (select 1 from public.waitlist_entries where ref_code = lower(v_code)) or exists (select 1 from public.referral_codes where code = lower(v_code)) then
    raise exception 'code_taken' using errcode = '23505';
  end if;
  update public.studios set status = 'partner', partner_code = v_code where id = p_studio and status <> 'partner' returning contact_email::text into v_email;
  if v_email is null then
    raise exception 'studio_unknown' using errcode = 'P0001';
  end if;
  if p_credits > 0 then perform private.move_credits(p_studio, p_credits, 'admin', null); end if;
  perform private.log_action('studio.approve', 'studios', p_studio::text, jsonb_build_object('credits', p_credits, 'code', v_code));
  return v_email;
end;
$$;

create function public.admin_add_credits(p_studio uuid, p_credits integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_credits not between -100 and 100 or p_credits = 0 then
    raise exception 'studio_invalid' using errcode = '22023';
  end if;
  perform private.move_credits(p_studio, p_credits, 'admin', null);
  perform private.log_action('studio.credits', 'studios', p_studio::text, jsonb_build_object('credits', p_credits));
end;
$$;

create function public.admin_suspend_studio(p_studio uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  update public.studios set status = 'suspended' where id = p_studio and status <> 'suspended';
  perform private.log_action('studio.suspend', 'studios', p_studio::text, '{}');
end;
$$;

-- ---------------------------------------------------------------------------
-- Permessi delle funzioni
-- ---------------------------------------------------------------------------
revoke execute on function public.studio_set_couple(uuid, text, public.access_mode), public.studio_send_review(uuid, text, boolean), public.studio_unlock(uuid),
  public.studio_create_code(uuid), public.my_studio_invitations(), public.studio_invite(uuid, text, public.studio_member_role), public.accept_studio_invites(), public.studio_team(uuid),
  public.admin_studios(), public.admin_approve_studio(uuid, integer, text), public.admin_add_credits(uuid, integer), public.admin_suspend_studio(uuid) from public, anon;
grant execute on function public.studio_set_couple(uuid, text, public.access_mode), public.studio_send_review(uuid, text, boolean), public.studio_unlock(uuid),
  public.studio_create_code(uuid), public.my_studio_invitations(), public.studio_invite(uuid, text, public.studio_member_role), public.accept_studio_invites(), public.studio_team(uuid),
  public.admin_studios(), public.admin_approve_studio(uuid, integer, text), public.admin_add_credits(uuid, integer), public.admin_suspend_studio(uuid) to authenticated;
revoke execute on function public.review_open(text, boolean), public.review_comment(text, text, text, text), public.review_approve(text) from public;
grant execute on function public.review_open(text, boolean), public.review_comment(text, text, text, text), public.review_approve(text) to anon, authenticated;
revoke execute on function private.require_studio_work(uuid), private.move_credits(uuid, integer, text, uuid), private.review_access(text), private.guard_studio_choices(), private.partner_referral(),
  private.review_invitation(), private.logo_studio(text) from public;
grant execute on function private.review_invitation(), private.photo_invitation(text) to anon, authenticated;
grant execute on function private.logo_studio(text) to authenticated;
