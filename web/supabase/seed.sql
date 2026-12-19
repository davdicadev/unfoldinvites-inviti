-- Dati finti per lo sviluppo locale (mai dati reali). Le email usano il dominio riservato .test.
-- Accesso in locale: si chiede il codice con una di queste email e lo si legge in Mailpit (http://127.0.0.1:54324).
--   giulia.marco@unfold.test   coppia con una bozza propria
--   atelier@unfold.test        planner, owner dello studio "Atelier del Lago" (partner)
--   assistente@unfold.test     collaboratrice dello studio (sola lettura)
--   chiara.luca@unfold.test    coppia cliente del planner (approva l'invito)
--   admin@unfold.test          admin (serve anche la 2FA TOTP per vedere i dati)

-- Utenti (il trigger crea i profili)
-- I campi token vanno stringhe vuote (non NULL), altrimenti Supabase Auth non trova l'utente.
insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, reauthentication_token)
values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated', 'giulia.marco@unfold.test', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'atelier@unfold.test', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated', 'assistente@unfold.test', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated', 'chiara.luca@unfold.test', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '55555555-5555-5555-5555-555555555555', 'authenticated', 'authenticated', 'admin@unfold.test', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', '');

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, 'email', jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), now(), now(), now()
from auth.users u where u.email like '%@unfold.test';

update public.profiles set display_name = 'Giulia & Marco' where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set display_name = 'Elena (Atelier del Lago)', role = 'planner' where id = '22222222-2222-2222-2222-222222222222';
update public.profiles set display_name = 'Sara', role = 'collaborator' where id = '33333333-3333-3333-3333-333333333333';
update public.profiles set display_name = 'Chiara & Luca' where id = '44444444-4444-4444-4444-444444444444';
update public.profiles set display_name = 'Admin', role = 'admin' where id = '55555555-5555-5555-5555-555555555555';

-- Template (catalogo)
insert into public.templates (id, collection, product, name, is_published, sort_order) values
  ('madreperla', 'madreperla', 'invitation', 'Madreperla', true, 1),
  ('santorini', 'santorini', 'invitation', 'Santorini', true, 2),
  ('zagara', 'zagara', 'invitation', 'Zagara', true, 3),
  ('madreperla-std', 'madreperla', 'save_the_date', 'Madreperla · Save the Date', false, 4),
  ('madreperla-popup', 'madreperla', 'save_the_date_popup', 'Madreperla · Save the Date 3D Pop-Up', false, 5),
  ('zagara-std', 'zagara', 'save_the_date', 'Zagara · Save the Date', false, 6),
  ('zagara-popup', 'zagara', 'save_the_date_popup', 'Zagara · Save the Date 3D Pop-Up', false, 7);

-- Musica DI PROVA (file in supabase/storage/music, generati da scripts/make-test-music.py).
-- I brani veri, con diritti verificati, li caricherà l'admin dal backoffice.
insert into public.music_tracks (title, mood, file_path, duration_seconds, is_basic, rights_verified, is_published, sort_order) values
  ('Valzer sul lago', 'romantico', 'valzer-sul-lago.mp3', 24, true, true, true, 1),
  ('Mattino a Bellagio', 'luminoso', 'mattino-a-bellagio.mp3', 24, true, true, true, 2),
  ('Promessa', 'emozionante', 'promessa.mp3', 24, false, true, true, 3),
  ('Luce di giugno', 'allegro', 'luce-di-giugno.mp3', 24, false, true, true, 4),
  ('Giardino di aranci', 'mediterraneo', 'giardino-di-aranci.mp3', 24, false, true, true, 5),
  ('Ultimo ballo', 'elegante', 'ultimo-ballo.mp3', 24, false, true, true, 6),
  ('Brano nascosto', 'prova', 'promessa.mp3', 24, false, false, false, 7);

-- Studio del planner (il trigger aggiunge l'owner), poi approvato come partner
insert into public.studios (id, name, contact_email, zone, weddings_per_year, signature, created_by)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Atelier del Lago', 'atelier@unfold.test', 'Lago di Como', '11-30', 'Curato da Atelier del Lago', '22222222-2222-2222-2222-222222222222');
update public.studios set status = 'partner', partner_credits = 10, partner_code = 'ATELIERLAGO'
where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
insert into public.studio_members (studio_id, user_id, role)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'viewer');

-- Invito della coppia (scenario 1), tre giorni di festa
insert into public.invitations (id, owner_id, template_id, slug, days, content, languages, event_date)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'madreperla', 'giulia-e-marco',
  '[{"date":"2027-06-11","label":"Welcome party"},{"date":"2027-06-12","label":"Il sì"},{"date":"2027-06-13","label":"Brunch"}]',
  '{"names":{"a":"Giulia","b":"Marco"},"place":"Villa Serbelloni, Bellagio"}',
  array['it', 'en'], '2027-06-12'
);

-- Invito preparato dal planner (scenario 2) per Chiara & Luca, in revisione
insert into public.invitations (id, owner_id, studio_id, template_id, slug, days, content, event_date, status)
values (
  'cccccccc-cccc-cccc-cccc-cccccccccccc', null, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'madreperla', 'chiara-e-luca',
  '[{"date":"2027-09-18","label":"Il sì"}]',
  '{"names":{"a":"Chiara","b":"Luca"},"place":"Villa Erba, Cernobbio"}',
  '2027-09-18', 'in_review'
);
insert into public.invitation_access (invitation_id, email, user_id, mode, created_by)
values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'chiara.luca@unfold.test', '44444444-4444-4444-4444-444444444444', 'review', '22222222-2222-2222-2222-222222222222');
insert into public.review_comments (invitation_id, section_ref, body, author_id, author_name)
values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'programma', 'Il ricevimento inizia alle 19:30, non alle 19:00.', '44444444-4444-4444-4444-444444444444', 'Chiara');

-- Ospiti (nuclei). Le risposte RSVP vivono in D1 (Fase 2).
insert into public.guests (invitation_id, household_name, people_count, invited_days, table_label) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Famiglia Rossi', 4, array[0, 1, 2]::smallint[], 'Tavolo 1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Zia Paola', 1, array[1]::smallint[], 'Tavolo 2'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Famiglia Bianchi', 3, array[0]::smallint[], 'Tavolo 4');

-- Lancio
insert into public.gift_codes (code, source, expires_at, created_by)
values ('UNFOLD-PROVA1', 'waitlist', now() + interval '60 days', '55555555-5555-5555-5555-555555555555');
insert into public.waitlist_entries (email, name, wedding_month, wedding_year, ref_code, source, confirmed_at)
values ('lista@unfold.test', 'Anna', 6, 2027, 'anna7k', 'instagram', now());
