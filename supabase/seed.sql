-- Dati finti per lo sviluppo in locale. Mai dati reali.
-- Le email finiscono in Mailpit (http://localhost:54324): nessuna esce davvero.

-- Utenti: si entra con email + codice. Gli indirizzi .test non esistono.
insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated',
   'admin@unfold.test', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated',
   'collaboratrice@unfold.test', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated',
   'giulia.marco@esempio.test', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-444444444444', 'authenticated', 'authenticated',
   'anna.luca@esempio.test', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u;

-- I profili li crea il trigger; qui si assegnano i ruoli dello staff.
update public.profiles set role = 'admin', display_name = 'Admin di prova' where id = '11111111-1111-4111-8111-111111111111';
update public.profiles set role = 'collaborator', display_name = 'Collaboratrice di prova' where id = '22222222-2222-4222-8222-222222222222';
update public.profiles set display_name = 'Giulia e Marco' where id = '33333333-3333-4333-8333-333333333333';
update public.profiles set display_name = 'Anna e Luca' where id = '44444444-4444-4444-8444-444444444444';

insert into public.templates (id, product, name, schema_version, is_visible, sort_order) values
  ('madreperla', 'invitation', 'Madreperla', 1, true, 1),
  ('inchiostro-di-lago', 'invitation', 'Inchiostro di lago', 1, false, 2),
  ('giardino-di-ulivi', 'invitation', 'Giardino d''ulivi', 1, false, 3),
  ('madreperla-std', 'save_the_date', 'Madreperla · Save the Date', 1, false, 10);

insert into public.reserved_slugs (slug, reason)
select s, 'percorso del sito' from unnest(array[
  'admin', 'api', 'accedi', 'login', 'logout', 'area', 'account', 'profilo', 'catalogo', 'template', 'buste',
  'prezzi', 'pubblica', 'wizard', 'bozza', 'anteprima', 'aiuto', 'assistenza', 'supporto', 'contatti',
  'privacy', 'termini', 'cookie', 'candidature', 'candidatura', 'lista-attesa', 'rsvp', 'static', 'assets',
  'media', 'images', 'fonts', 'unfold', 'unfoldinvites', 'www', 'mail', 'blog', 'stato', 'status', 'auth'
]) as s
union all
select s, 'codice lingua' from unnest(array['it', 'en', 'es', 'fr', 'de', 'pt', 'nl', 'ar']) as s;

insert into public.invitations (id, owner_id, product, tier, template_id, slug, status, event_date, event_end_date,
  content, languages, published_at, expires_at)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'invitation', 'complete',
   'madreperla', 'giulia-e-marco-prova', 'published', '2027-06-12', '2027-06-13',
   '{"couple": {"first": "Giulia", "second": "Marco"}, "days": [{"date": "2027-06-11", "title": {"it": "Welcome party", "en": "Welcome party"}}, {"date": "2027-06-12", "main": true}, {"date": "2027-06-13", "title": {"it": "Brunch dei saluti", "en": "Farewell brunch"}}]}',
   '{it,en}', now() - interval '2 days', '2028-06-13'),
  ('aaaaaaaa-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'invitation', 'essential',
   'madreperla', null, 'draft', '2027-07-03', null,
   '{"couple": {"first": "Anna", "second": "Luca"}}', '{it}', null, null);

insert into public.gift_codes (code, product, tier, note, expires_at, used_by, used_at, used_for, created_by) values
  ('UNF-7K2M-Q9XA', 'invitation', 'complete', 'Prova: già usato', '2027-03-31', '33333333-3333-4333-8333-333333333333', now() - interval '2 days', 'aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111'),
  ('UNF-3HD8-PL2C', 'invitation', 'complete', 'Prova: libero', '2027-03-31', null, null, null, '11111111-1111-4111-8111-111111111111'),
  ('UNF-9TRB-6MKD', 'invitation', 'essential', 'Prova: libero', '2027-03-31', null, null, null, '11111111-1111-4111-8111-111111111111'),
  ('UNF-W4QE-81NZ', 'save_the_date', null, 'Prova: libero', '2027-03-31', null, null, null, '11111111-1111-4111-8111-111111111111');

insert into public.music_tracks (title, mood, storage_path, duration_seconds, min_tier, sort_order) values
  ('Prima luce', 'Romantico', 'music/prima-luce.mp3', 168, 'essential', 1),
  ('Valzer sul lago', 'Elegante', 'music/valzer-sul-lago.mp3', 192, 'complete', 2);

insert into public.applications (names, email, event_date, event_end_date, location, guests, languages, preferred_template, message) values
  ('Sara e Tommaso', 'sara.tommaso@esempio.test', '2027-09-18', '2027-09-19', 'Langhe', 90, '{it,en}', 'madreperla',
   'Metà degli invitati arriva dall''Olanda: ci serve un invito che parli anche inglese.');

insert into public.reviews (author_id, invitation_id, kind, body, rating, display_name, status, approved_at) values
  ('33333333-3333-4333-8333-333333333333', 'aaaaaaaa-0000-4000-8000-000000000001', 'text',
   'Gli zii inglesi hanno aperto la busta in videochiamata.', 5, 'Giulia e Marco', 'approved', now());
