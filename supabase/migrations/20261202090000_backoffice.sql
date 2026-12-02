-- Fase 6 · Backoffice.
--
-- 1. Candidature dal sito: invio con limiti (senza account), approvazione con due codici
--    regalo (invito + Save the Date) e rifiuto. Decisioni del 1° dicembre.
-- 2. Recensioni: una per invito pubblicato, video facoltativo (bucket privato), approvazione
--    dello staff, "in home" scelte dallo staff. I video approvati sono leggibili da tutti.
-- 3. Inviti: l'admin può ritirare un invito (offline subito) e rimetterlo online.
-- 4. Statistiche del wizard: contatori anonimi per i primi passi, passi per invito dopo.
-- 5. Template e musica: le modifiche dell'admin finiscono nel registro; l'admin carica i brani.
-- 6. Registro: lo staff legge le attività del giorno (collaboratori compresi).

-- ---------------------------------------------------------------------------
-- 1. Candidature
-- ---------------------------------------------------------------------------
alter table public.applications
  add column consent_at timestamptz,
  add column invitation_code text references public.gift_codes (code) on delete set null,
  add column std_code text references public.gift_codes (code) on delete set null,
  add column email_sent_at timestamptz;

-- Una sola candidatura aperta per email.
create unique index applications_one_open_per_email on public.applications (lower(email)) where status = 'new';

-- Le candidature cambiano solo con le funzioni qui sotto (approva, rifiuta, email inviata).
revoke update on public.applications from authenticated;

/**
 * Invio dal modulo del sito (anche senza account). Il controllo anti-bot è fatto dal server
 * prima di chiamare la funzione; qui ci sono i limiti: 60 candidature all'ora in tutto e
 * una sola aperta per email. Risponde sempre 'ok' a un'email già candidata, per non rivelarlo.
 */
create function public.submit_application(
  p_names text, p_email text, p_event_date date, p_location text, p_guests integer,
  p_template text, p_message text
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_id uuid;
begin
  if (select count(*) from public.applications where created_at > now() - interval '1 hour') >= 60 then
    return 'busy';
  end if;
  if p_event_date is not null and p_event_date <= current_date then
    return 'invalid';
  end if;
  insert into public.applications (names, email, event_date, event_end_date, location, guests, preferred_template, message, consent_at)
  values (trim(p_names), v_email, p_event_date, p_event_date, nullif(trim(p_location), ''), p_guests,
          (select id from public.templates where id = p_template and is_visible), nullif(trim(p_message), ''), now())
  on conflict do nothing
  returning id into v_id;
  if v_id is not null then
    perform private.audit('application.submitted', 'applications', v_id::text, jsonb_build_object('names', trim(p_names)));
  end if;
  return 'ok';
exception
  when check_violation or not_null_violation then return 'invalid';
end;
$$;
revoke all on function public.submit_application(text, text, date, text, integer, text, text) from public;
grant execute on function public.submit_application(text, text, date, text, integer, text, text) to anon, authenticated;

create function private.new_gift_code(p_product public.product_kind, p_note text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
begin
  loop
    v_code := private.random_gift_code();
    begin
      insert into public.gift_codes (code, product, note, created_by) values (v_code, p_product, p_note, (select auth.uid()));
      return v_code;
    exception when unique_violation then
      -- raro: si riprova con un altro codice
    end;
  end loop;
end;
$$;
revoke all on function private.new_gift_code(public.product_kind, text) from public, anon, authenticated;

/** Approvazione (staff): due codici monouso, invito e Save the Date, legati alla candidatura. */
create function public.approve_application(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_app public.applications;
  v_inv text;
  v_std text;
begin
  if not private.is_staff() then
    raise exception 'solo lo staff verificato' using errcode = '42501';
  end if;
  select * into v_app from public.applications where id = p_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'notFound');
  end if;
  if v_app.status <> 'new' then
    return jsonb_build_object('ok', false, 'reason', 'alreadyReviewed');
  end if;
  v_inv := private.new_gift_code('invitation', 'Candidatura: ' || left(v_app.names, 80));
  v_std := private.new_gift_code('save_the_date', 'Candidatura: ' || left(v_app.names, 80));
  update public.applications
     set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now(),
         invitation_code = v_inv, std_code = v_std
   where id = p_id;
  perform private.audit('application.approved', 'applications', p_id::text,
    jsonb_build_object('names', v_app.names, 'codes', jsonb_build_array(v_inv, v_std)));
  return jsonb_build_object('ok', true, 'email', v_app.email, 'names', v_app.names,
    'invitationCode', v_inv, 'stdCode', v_std);
end;
$$;
revoke all on function public.approve_application(uuid) from public, anon;
grant execute on function public.approve_application(uuid) to authenticated;

create function public.reject_application(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_staff() then
    raise exception 'solo lo staff verificato' using errcode = '42501';
  end if;
  update public.applications set status = 'rejected', reviewed_by = (select auth.uid()), reviewed_at = now()
   where id = p_id and status = 'new';
  if not found then return false; end if;
  perform private.audit('application.rejected', 'applications', p_id::text, '{}');
  return true;
end;
$$;
revoke all on function public.reject_application(uuid) from public, anon;
grant execute on function public.reject_application(uuid) to authenticated;

/** Email con i codici partita: si registra, così lo staff sa se rimandarla. */
create function public.mark_application_email_sent(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_staff() then
    raise exception 'solo lo staff verificato' using errcode = '42501';
  end if;
  update public.applications set email_sent_at = now() where id = p_id and status = 'approved';
end;
$$;
revoke all on function public.mark_application_email_sent(uuid) from public, anon;
grant execute on function public.mark_application_email_sent(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Recensioni
-- ---------------------------------------------------------------------------
alter table public.reviews
  add column featured_at timestamptz,
  add constraint reviews_featured_only_approved check (featured_at is null or status = 'approved');
create unique index reviews_one_per_invitation on public.reviews (invitation_id) where invitation_id is not null;

-- La coppia recensisce solo un suo invito pubblicato; il video sta nella sua cartella.
drop policy "recensioni: il cliente scrive le sue" on public.reviews;
create policy "recensioni: il cliente recensisce un suo invito pubblicato"
  on public.reviews for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (select 1 from public.invitations i
                 where i.id = invitation_id and i.owner_id = (select auth.uid()) and i.status = 'published')
    and (video_path is null or video_path like (select auth.uid())::text || '/%')
  );
revoke update on public.reviews from authenticated;
grant update (status, featured_at, approved_at) on public.reviews to authenticated;

create function private.reviews_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status or new.featured_at is distinct from old.featured_at then
    perform private.audit('review.updated', 'reviews', new.id::text,
      jsonb_build_object('status', new.status, 'featured', new.featured_at is not null));
  end if;
  return new;
end;
$$;
create trigger reviews_audit after update on public.reviews
  for each row execute function private.reviews_audit();

create policy "video recensioni: la coppia li carica nella sua cartella"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'review-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "video recensioni: la coppia vede i suoi, lo staff tutti, gli altri quelli approvati"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'review-videos' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select private.is_staff())
    or exists (select 1 from public.reviews r where r.video_path = name and r.status = 'approved')
  ));

-- ---------------------------------------------------------------------------
-- 3. Inviti ritirati dall'admin
-- ---------------------------------------------------------------------------
alter table public.invitations
  add column suspended_at timestamptz,
  add column suspended_reason text check (char_length(suspended_reason) <= 200);

create function public.admin_set_invitation_suspended(p_id uuid, p_suspended boolean, p_reason text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_inv public.invitations;
begin
  if not private.is_admin() then
    raise exception 'solo un admin verificato' using errcode = '42501';
  end if;
  select * into v_inv from public.invitations where id = p_id for update;
  if not found or v_inv.status <> 'published' then
    return jsonb_build_object('ok', false, 'reason', 'notPublished');
  end if;
  update public.invitations
     set suspended_at = case when p_suspended then now() end,
         suspended_reason = case when p_suspended then nullif(trim(p_reason), '') end
   where id = p_id;
  perform private.audit(case when p_suspended then 'invitation.suspended' else 'invitation.restored' end,
    'invitations', p_id::text, jsonb_build_object('reason', nullif(trim(p_reason), ''), 'slug', v_inv.published_slug));
  return jsonb_build_object('ok', true, 'slug', v_inv.published_slug);
end;
$$;
revoke all on function public.admin_set_invitation_suspended(uuid, boolean, text) from public, anon;
grant execute on function public.admin_set_invitation_suspended(uuid, boolean, text) to authenticated;

-- Un invito ritirato non si ripubblica finché l'admin non lo rimette online.
create or replace function public.republish_invitation(p_invitation uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_inv public.invitations;
  v_changes integer;
  v_old jsonb;
  v_expires timestamptz;
begin
  select * into v_inv from public.invitations where id = p_invitation and owner_id = v_user for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'notFound');
  end if;
  if v_inv.status <> 'published' then
    return jsonb_build_object('ok', false, 'reason', 'notPublished');
  end if;
  if v_inv.expires_at <= now() then
    return jsonb_build_object('ok', false, 'reason', 'expired');
  end if;
  if v_inv.suspended_at is not null then
    return jsonb_build_object('ok', false, 'reason', 'suspended');
  end if;
  v_changes := v_inv.slug_changes;
  if v_inv.slug is distinct from v_inv.published_slug then
    if v_changes >= 5 then
      return jsonb_build_object('ok', false, 'reason', 'slugLimit');
    end if;
    if exists (select 1 from public.invitation_slugs s where s.slug = v_inv.slug and s.invitation_id <> v_inv.id) then
      return jsonb_build_object('ok', false, 'reason', 'slugTaken');
    end if;
    v_changes := v_changes + 1;
    insert into public.invitation_slugs (slug, invitation_id) values (v_inv.slug, v_inv.id) on conflict do nothing;
  end if;

  v_expires := private.invitation_expiry(v_inv.product, coalesce(v_inv.event_end_date, v_inv.event_date));
  update public.invitations
     set published_slug = v_inv.slug, slug_changes = v_changes, expires_at = v_expires,
         publish_version = publish_version + 1
   where id = v_inv.id;
  select coalesce(jsonb_agg(s.slug), '[]'::jsonb) into v_old
    from public.invitation_slugs s where s.invitation_id = v_inv.id and s.slug <> v_inv.slug;
  perform private.audit('invitation.republished', 'invitations', v_inv.id::text,
    jsonb_build_object('slug', v_inv.slug, 'slugChanges', v_changes));

  return jsonb_build_object('ok', true, 'slug', v_inv.slug, 'oldSlugs', v_old,
    'expiresAt', v_expires, 'version', v_inv.publish_version + 1, 'slugChanges', v_changes);
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Statistiche del wizard
-- ---------------------------------------------------------------------------
-- Primi passi (prima di avere una bozza): solo contatori giornalieri, nessun dato personale.
create table public.funnel_counters (
  day date not null default current_date,
  step text not null check (step in ('template', 'email', 'code')),
  count integer not null default 0,
  primary key (day, step)
);
alter table public.funnel_counters enable row level security;
revoke all on public.funnel_counters from anon, authenticated;
grant select on public.funnel_counters to authenticated;
create policy "contatori: li legge lo staff verificato"
  on public.funnel_counters for select to authenticated using ((select private.is_staff()));

create function public.track_funnel(p_step text) returns void
language sql security definer set search_path = '' as $$
  insert into public.funnel_counters (step, count) values (p_step, 1)
  on conflict (day, step) do update set count = public.funnel_counters.count + 1;
$$;
revoke all on function public.track_funnel(text) from public;
grant execute on function public.track_funnel(text) to anon, authenticated;

-- Passi di una bozza: la prima volta che la coppia ci arriva.
create table public.invitation_steps (
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  step text not null check (step in ('giorni', 'pagine', 'foto', 'musica', 'lingue', 'link', 'anteprima', 'pubblicato')),
  first_at timestamptz not null default now(),
  primary key (invitation_id, step)
);
alter table public.invitation_steps enable row level security;
revoke all on public.invitation_steps from anon, authenticated;
grant select on public.invitation_steps to authenticated;
create policy "passi: li legge lo staff verificato"
  on public.invitation_steps for select to authenticated using ((select private.is_staff()));

create function public.track_invitation_step(p_invitation uuid, p_step text) returns void
language sql security definer set search_path = '' as $$
  insert into public.invitation_steps (invitation_id, step)
  select i.id, p_step from public.invitations i where i.id = p_invitation and i.owner_id = (select auth.uid())
  on conflict do nothing;
$$;
revoke all on function public.track_invitation_step(uuid, text) from public, anon;
grant execute on function public.track_invitation_step(uuid, text) to authenticated;

/** Il percorso del wizard negli ultimi giorni: quante persone o bozze arrivano a ogni passo. */
create function public.admin_funnel(p_days integer) returns table (step text, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then
    raise exception 'solo lo staff verificato' using errcode = '42501';
  end if;
  return query
    select c.step, sum(c.count)::bigint from public.funnel_counters c
     where p_days is null or c.day > current_date - p_days group by c.step
    union all
    select s.step, count(*)::bigint from public.invitation_steps s
     where p_days is null or s.first_at > now() - make_interval(days => p_days) group by s.step;
end;
$$;
revoke all on function public.admin_funnel(integer) from public, anon;
grant execute on function public.admin_funnel(integer) to authenticated;

-- La pubblicazione è un passo del percorso.
create function private.track_published() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and old.status = 'draft' then
    insert into public.invitation_steps (invitation_id, step) values (new.id, 'pubblicato') on conflict do nothing;
  end if;
  return new;
end;
$$;
create trigger invitations_track_published after update of status on public.invitations
  for each row execute function private.track_published();

-- ---------------------------------------------------------------------------
-- 5. Template e musica
-- ---------------------------------------------------------------------------
create function private.catalog_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.audit(tg_table_name || '.' || lower(tg_op), tg_table_name,
    coalesce(new.id, old.id)::text,
    case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end);
  return coalesce(new, old);
end;
$$;
create trigger templates_audit after update on public.templates
  for each row execute function private.catalog_audit();
create trigger music_tracks_audit after insert or update or delete on public.music_tracks
  for each row execute function private.catalog_audit();

create policy "musica: la carica un admin verificato"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'music' and (select private.is_admin()));
create policy "musica: l'admin verificato elenca i file (controllo del caricamento)"
  on storage.objects for select to authenticated
  using (bucket_id = 'music' and (select private.is_admin()));
create policy "musica: la cancella un admin verificato"
  on storage.objects for delete to authenticated
  using (bucket_id = 'music' and (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 6. Registro: lo staff legge le attività recenti
-- ---------------------------------------------------------------------------
drop policy "registro: lo leggono solo gli admin verificati" on public.audit_log;
create policy "registro: lo legge lo staff verificato"
  on public.audit_log for select to authenticated using ((select private.is_staff()));

-- ---------------------------------------------------------------------------
-- 7. Link riservati anche in produzione (prima erano solo nei dati di prova)
-- ---------------------------------------------------------------------------
insert into public.reserved_slugs (slug, reason)
select s, 'percorso del sito' from unnest(array[
  'admin', 'api', 'accedi', 'login', 'logout', 'area', 'account', 'profilo', 'catalogo', 'template', 'buste',
  'prezzi', 'pubblica', 'wizard', 'bozza', 'anteprima', 'aiuto', 'assistenza', 'supporto', 'contatti',
  'privacy', 'termini', 'cookie', 'candidature', 'candidatura', 'lista-attesa', 'rsvp', 'static', 'assets',
  'media', 'images', 'fonts', 'frame', 'unfold', 'unfoldinvites', 'www', 'mail', 'blog', 'stato', 'status', 'auth'
]) as s
union all
select s, 'codice lingua' from unnest(array['it', 'en', 'es', 'fr', 'de', 'pt', 'nl', 'ar']) as s
on conflict do nothing;
