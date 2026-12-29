-- Test dei permessi (RLS) sui dati finti di seed.sql. Si lanciano con: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(105);

-- Impersona un utente come farebbe l'API: ruolo authenticated + JWT con sub e livello di autenticazione.
create function pg_temp.as_user(p_id uuid, p_aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated', 'aal', p_aal, 'amr', json_build_array(json_build_object('method', case p_aal when 'aal2' then 'totp' else 'otp' end, 'timestamp', extract(epoch from now())::bigint)))::text, true);
end;
$$;

create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
end;
$$;

create function pg_temp.reset() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

-- Ogni tabella pubblica ha la RLS attiva
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0, 'RLS attiva su tutte le tabelle di public'
);

-- ---------------------------------------------------------------------------
-- Anonimo
-- ---------------------------------------------------------------------------
select pg_temp.as_anon();
select is((select count(*)::int from templates), 3, 'anonimo: vede solo i template pubblicati');
select throws_ok('select * from invitations', '42501', null, 'anonimo: nessun accesso agli inviti');
select throws_ok('select * from guests', '42501', null, 'anonimo: nessun accesso agli ospiti');
select throws_ok('select * from gift_codes', '42501', null, 'anonimo: nessun accesso ai codici regalo');
select pg_temp.reset();

-- ---------------------------------------------------------------------------
-- Coppia (Giulia & Marco)
-- ---------------------------------------------------------------------------
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select results_eq('select slug from invitations', array['giulia-e-marco'], 'coppia: vede solo il proprio invito');
select is((select count(*)::int from guests), 2, 'coppia: vede solo i propri ospiti');
select is((select count(*)::int from profiles), 1, 'coppia: vede solo il proprio profilo');
select is((select count(*)::int from studios), 0, 'coppia: non vede gli studi');
select is((select count(*)::int from gift_codes), 0, 'coppia: non vede i codici regalo');
select is((select count(*)::int from waitlist_entries), 0, 'coppia: non vede la lista d''attesa');

select lives_ok(
  $$update invitations set content = '{"names":{"a":"Giulia","b":"Marco"},"place":"Bellagio"}' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  'coppia: modifica i contenuti della propria bozza'
);
select throws_ok(
  $$update invitations set status = 'published' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  '42501', null, 'coppia: non può pubblicare da sola (serve il server)'
);
select throws_ok($$update profiles set role = 'admin'$$, '42501', null, 'coppia: non può darsi il ruolo admin');

-- Modificare l'invito del planner non ha effetto (0 righe)
update invitations set content = '{}' where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
select pg_temp.reset();
select isnt((select content from invitations where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'), '{}'::jsonb,
  'coppia: non può toccare l''invito di un altro');

select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select lives_ok(
  $$insert into invitations (template_id, slug) values ('madreperla', 'seconda-bozza')$$,
  'coppia: crea una nuova bozza'
);
select throws_ok(
  $$insert into invitations (template_id, owner_id) values ('madreperla', '22222222-2222-2222-2222-222222222222')$$,
  '42501', null, 'coppia: non crea inviti a nome di altri'
);
select throws_ok(
  $$insert into invitations (template_id, studio_id, owner_id) values ('madreperla', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', null)$$,
  '42501', null, 'coppia: non crea inviti per uno studio'
);
select lives_ok(
  $$insert into funnel_events (event, props) values ('editor.step', '{"step":2}')$$,
  'coppia: registra eventi del funnel'
);
select is((select count(*)::int from funnel_events), 0, 'coppia: non legge il funnel');
select pg_temp.reset();

-- ---------------------------------------------------------------------------
-- Planner owner (Atelier del Lago)
-- ---------------------------------------------------------------------------
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select results_eq('select slug from invitations', array['chiara-e-luca'], 'planner: vede solo gli inviti del suo studio');
select is((select count(*)::int from guests), 1, 'planner: vede solo gli ospiti del suo studio');
select is((select count(*)::int from review_comments), 1, 'planner: vede i commenti degli sposi');
select lives_ok(
  $$update review_comments set status = 'resolved' where invitation_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'$$,
  'planner: segna un commento come sistemato'
);
select is((select resolved_by from review_comments limit 1), '22222222-2222-2222-2222-222222222222'::uuid,
  'planner: il commento risulta sistemato da lui');
select lives_ok(
  $$insert into invitations (template_id, studio_id, owner_id, slug) values ('madreperla', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', null, 'nuova-coppia')$$,
  'planner partner: crea un invito per una coppia'
);
select throws_ok(
  $$update studios set partner_credits = 999 where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  '42501', null, 'planner: non può aumentarsi i crediti partner'
);
select lives_ok(
  $$update studios set signature = 'Curato da Atelier del Lago · Como' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'planner owner: modifica la firma dello studio'
);
select pg_temp.reset();

-- ---------------------------------------------------------------------------
-- Collaboratrice in sola lettura (viewer)
-- ---------------------------------------------------------------------------
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select is((select count(*)::int from invitations), 2, 'viewer: vede gli inviti dello studio');
update invitations set content = '{}' where studio_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select throws_ok(
  $$insert into guests (invitation_id, household_name) values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Intruso')$$,
  '42501', null, 'viewer: non aggiunge ospiti'
);
select throws_ok(
  $$insert into studio_members (studio_id, user_id, role) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'editor')$$,
  '42501', null, 'viewer: non aggiunge membri allo studio'
);
select pg_temp.reset();
select is((select count(*)::int from invitations where slug = 'chiara-e-luca' and content = '{}'), 0,
  'viewer: le sue modifiche agli inviti non hanno effetto');

-- ---------------------------------------------------------------------------
-- Sposi collegati all'invito del planner (modalità review)
-- ---------------------------------------------------------------------------
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select results_eq('select slug from invitations', array['chiara-e-luca'], 'sposi in revisione: vedono l''invito del planner');
select lives_ok(
  $$insert into review_comments (invitation_id, section_ref, body) values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'copertina', 'Bellissimo!')$$,
  'sposi in revisione: commentano'
);
update invitations set content = '{}' where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
select is((select count(*)::int from studios), 0, 'sposi in revisione: non vedono lo studio');
select pg_temp.reset();
select isnt((select content from invitations where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'), '{}'::jsonb,
  'sposi in revisione: non modificano l''invito');

-- ---------------------------------------------------------------------------
-- Versione dell'invito: si cambia solo in bozza
-- ---------------------------------------------------------------------------
select pg_temp.as_user('11111111-1111-1111-1111-111111111111', 'aal1');
select lives_ok(
  $$update invitations set tier = 'essential' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  'sposi: cambiano versione alla loro bozza'
);
select lives_ok(
  $$insert into invitations (template_id, tier, days, content) values ('madreperla', 'essential', '[]', '{}')$$,
  'sposi: creano una bozza Essential'
);
select lives_ok(
  $$insert into invitations (template_id, days, content) values ('madreperla', '[]', '{}') returning id$$,
  'sposi: creano una bozza e ne leggono subito l''id (insert … returning)'
);
select pg_temp.reset();
update invitations set status = 'published', published_at = now() where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111', 'aal1');
select throws_ok(
  $$update invitations set tier = 'complete' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  '42501', null, 'sposi: non cambiano versione a un invito pubblicato'
);
select pg_temp.reset();

-- ---------------------------------------------------------------------------
-- Foto degli inviti (storage privato)
-- ---------------------------------------------------------------------------
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select lives_ok(
  $$insert into storage.objects (bucket_id, name) values ('invitation-photos', '11111111-1111-1111-1111-111111111111/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/0e0e0e0e-0e0e-4e0e-8e0e-0e0e0e0e0e0e.webp')$$,
  'sposi: caricano una foto nel proprio invito'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('invitation-photos', '44444444-4444-4444-4444-444444444444/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f.webp')$$,
  '42501', null, 'sposi: non caricano nella cartella di un altro utente'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('invitation-photos', '11111111-1111-1111-1111-111111111111/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/foto.jpg')$$,
  '42501', null, 'sposi: solo percorsi <utente>/<invito>/<uuid>.webp'
);
select is((select count(*)::int from storage.objects where bucket_id = 'invitation-photos'), 1, 'sposi: vedono le foto del proprio invito');
select pg_temp.reset();

select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select is((select count(*)::int from storage.objects where bucket_id = 'invitation-photos'), 0, 'altri sposi: non vedono le foto altrui');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('invitation-photos', '44444444-4444-4444-4444-444444444444/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f.webp')$$,
  '42501', null, 'altri sposi: non caricano foto in un invito altrui'
);
select pg_temp.reset();

select pg_temp.as_user('55555555-5555-5555-5555-555555555555', 'aal2');
select is((select count(*)::int from storage.objects where bucket_id = 'invitation-photos'), 0, 'admin con 2FA: NON vede le foto degli sposi');
select pg_temp.reset();

-- La cancellazione passa solo dalla Storage API (protetta dal trigger di Supabase): si prova nei test e2e.

-- ---------------------------------------------------------------------------
-- Traduzione automatica: solo dopo l'acquisto, al massimo 10 volte
-- ---------------------------------------------------------------------------
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select is(public.set_auto_translate('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true), true, 'sposi: scelgono la traduzione automatica prima dell''acquisto');
select is((select used from invitation_translations where invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 0, 'sposi: scegliere non consuma traduzioni');
select throws_ok(
  $$select public.claim_auto_translation('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '{}')$$,
  'P0001', 'translation_locked', 'sposi: prima dell''acquisto niente traduzione automatica'
);
select throws_ok(
  $$update invitations set unlocked_at = now() where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  '42501', null, 'sposi: non possono segnare da soli l''invito come acquistato'
);
select pg_temp.reset();
update invitations set unlocked_at = now() where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select is(public.claim_auto_translation('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '{"/a":"Ciao"}'), 9, 'sposi: dopo l''acquisto la prima traduzione lascia 9');
select pg_temp.reset();
update invitation_translations set used = 10 where invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$select public.claim_auto_translation('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '{}')$$,
  'P0001', 'translation_limit', 'sposi: dopo 10 traduzioni basta'
);
select pg_temp.reset();
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select throws_ok(
  $$select public.claim_auto_translation('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '{}')$$,
  '42501', 'translation_not_allowed', 'altri sposi: non usano le traduzioni di un invito altrui'
);
select is((select count(*)::int from invitation_translations), 0, 'altri sposi: non vedono le traduzioni altrui');
select throws_ok(
  $$select public.set_auto_translate('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true)$$,
  '42501', 'translation_not_allowed', 'altri sposi: non scelgono la traduzione automatica per un invito altrui'
);
select pg_temp.reset();

-- ---------------------------------------------------------------------------
-- Link: indirizzi unici, parole riservate, disponibilità solo per chi modifica
-- ---------------------------------------------------------------------------
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select results_eq(
  $$select status from public.check_slugs('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', array['giulia-e-marco', 'chiara-e-luca', 'admin', 'ab', 'giulia--marco', 'nuovo-indirizzo'])$$,
  array['current', 'taken', 'reserved', 'invalid', 'invalid', 'available'],
  'sposi: vedono se un indirizzo è libero, senza sapere di chi è'
);
select throws_ok(
  $$select * from public.check_slugs('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', array['a1','a2','a3','a4','a5','a6','a7','a8','a9'])$$,
  '22023', 'too_many_slugs', 'sposi: al massimo 8 indirizzi per volta'
);
select throws_ok(
  $$update invitations set slug = 'admin' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  '23514', 'slug_reserved', 'sposi: le parole riservate non si usano'
);
select throws_ok(
  $$update invitations set slug = 'chiara-e-luca' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  '23505', null, 'sposi: un indirizzo già preso non si usa'
);
select lives_ok(
  $$update invitations set slug = 'prova-pgtap-indirizzo-libero' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  'sposi: scelgono un indirizzo libero'
);
select throws_ok('select * from reserved_slugs', '42501', null, 'sposi: l''elenco delle parole riservate non si legge');
select pg_temp.reset();
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select throws_ok(
  $$select * from public.check_slugs('cccccccc-cccc-cccc-cccc-cccccccccccc', array['chiara-e-luca'])$$,
  '42501', 'slug_not_allowed', 'sposi in sola revisione: non controllano indirizzi'
);
select pg_temp.reset();

-- ---------------------------------------------------------------------------
-- Aiuto AI per i testi: 10 richieste prima dell'acquisto, 30 dopo
-- ---------------------------------------------------------------------------
update invitations set unlocked_at = null where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select is(public.claim_writing_help('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 9, 'sposi: in bozza la prima richiesta lascia 9');
select pg_temp.reset();
update invitation_writing_help set used_draft = 10 where invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$select public.claim_writing_help('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'writing_limit', 'sposi: in bozza dopo 10 richieste basta'
);
select throws_ok(
  $$update invitation_writing_help set used_draft = 0$$,
  '42501', null, 'sposi: il contatore non si azzera a mano'
);
select pg_temp.reset();
update invitations set unlocked_at = now() where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select is(public.claim_writing_help('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 29, 'sposi: dopo l''acquisto ne hanno altre 30');
select pg_temp.reset();
update invitation_writing_help set used_unlocked = 30 where invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$select public.claim_writing_help('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'writing_limit', 'sposi: dopo l''acquisto, finite le 30 basta'
);
select pg_temp.reset();
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select throws_ok(
  $$select public.claim_writing_help('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  '42501', 'writing_not_allowed', 'altri sposi: non usano l''aiuto di un invito altrui'
);
select is((select count(*)::int from invitation_writing_help), 0, 'altri sposi: non vedono i contatori altrui');
select pg_temp.reset();

-- ---------------------------------------------------------------------------
-- Save the Date e Pop-Up inclusi nel Complete: solo Complete sbloccato, stessa collezione
-- ---------------------------------------------------------------------------
update invitations set tier = 'complete', unlocked_at = now() where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select isnt(public.create_included_product('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'madreperla-std', '{"days":[]}'), null, 'sposi: con il Complete sbloccato nasce il Save the Date incluso');
select is((select count(*)::int from invitations where parent_invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and unlocked_at is not null), 1, 'sposi: il Save the Date incluso è già sbloccato');
select is(
  public.create_included_product('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'madreperla-std', '{}'),
  (select id from invitations where parent_invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and product = 'save_the_date'),
  'sposi: un solo Save the Date per invito'
);
select throws_ok($$select public.create_included_product('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'zagara-std', '{}')$$, '22023', 'included_template', 'sposi: niente prodotti di un''altra collezione');
select throws_ok($$select public.create_included_product('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'madreperla', '{}')$$, '22023', 'included_template', 'sposi: un invito non è un prodotto incluso');
select throws_ok($$update invitations set tier = 'essential' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$, '42501', null, 'sposi: sbloccato, la versione non si cambia più');
select throws_ok($$update invitations set parent_invitation_id = null where parent_invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$, '42501', null, 'sposi: il collegamento all''invito non si cambia a mano');
select pg_temp.reset();
update invitations set tier = 'essential' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select throws_ok($$select public.create_included_product('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'madreperla-popup', '{}')$$, 'P0001', 'included_not_entitled', 'sposi: con Essential niente prodotti inclusi');
select pg_temp.reset();
update invitations set tier = 'complete', unlocked_at = null where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select throws_ok($$select public.create_included_product('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'madreperla-popup', '{}')$$, 'P0001', 'included_not_entitled', 'sposi: senza codice usato niente prodotti inclusi');
select pg_temp.reset();
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select throws_ok($$select public.create_included_product('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'madreperla-popup', '{}')$$, '42501', 'included_not_allowed', 'altri sposi: niente prodotti inclusi su un invito altrui');
select pg_temp.reset();
delete from invitations where parent_invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
update invitations set unlocked_at = now() where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

-- ---------------------------------------------------------------------------
-- Da Essential sbloccato a Complete: solo con un codice Complete, solo il proprietario
-- ---------------------------------------------------------------------------
insert into gift_codes (code, tier, source, expires_at) values
  ('UNFOLD-UPGESS', 'essential', 'partner', now() + interval '30 days'),
  ('UNFOLD-UPGCOM', 'complete', 'waitlist', now() + interval '30 days');
update invitations set tier = 'essential', unlocked_at = now() where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select is((select status from public.check_upgrade_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-UPGESS')), 'tier_too_low', 'sposi: un codice Essential non basta per Complete');
select is((select status from public.check_upgrade_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-UPGCOM')), 'valid', 'sposi: il codice Complete vale per il passaggio');
select is(public.upgrade_with_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-UPGESS'), 'tier_too_low', 'sposi: con un codice Essential non si passa');
select is(public.upgrade_with_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-UPGCOM'), 'valid', 'sposi: con il codice Complete si passa a Complete');
select is((select tier::text from invitations where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 'complete', 'sposi: ora l''invito è Complete');
select throws_ok($$select public.upgrade_with_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-UPGCOM')$$, '42501', 'upgrade_not_allowed', 'sposi: un Complete non passa di nuovo');
select pg_temp.reset();
update invitations set tier = 'essential' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select throws_ok($$select public.check_upgrade_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-UPGCOM')$$, '42501', 'upgrade_not_allowed', 'altri sposi: niente passaggi su un invito altrui');
select pg_temp.reset();
delete from gift_codes where code in ('UNFOLD-UPGESS', 'UNFOLD-UPGCOM');

-- ---------------------------------------------------------------------------
-- Suggerimenti dei luoghi: tetti per invito e giornaliero, solo chi modifica l'invito
-- ---------------------------------------------------------------------------
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select is(public.claim_place_search('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'search'), 299, 'sposi: la prima ricerca lascia 299');
select is(public.claim_place_search('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'pick'), 39, 'sposi: il primo luogo scelto lascia 39');
select pg_temp.reset();
update invitation_place_search set searches = 300 where invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$select public.claim_place_search('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'search')$$,
  'P0001', 'place_limit', 'sposi: dopo 300 ricerche l''invito si ferma'
);
select pg_temp.reset();
update invitation_place_search set searches = 0 where invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
insert into private.place_search_daily (day, searches) values ((now() at time zone 'utc')::date, 300)
  on conflict (day) do update set searches = 300;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$select public.claim_place_search('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'search')$$,
  'P0001', 'place_daily_limit', 'sposi: a tetto giornaliero pieno nessuna ricerca'
);
select pg_temp.reset();
select is((select searches from invitation_place_search where invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 0, 'tetto giornaliero: la ricerca non scala dall''invito');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select throws_ok(
  $$select public.claim_place_search('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'search')$$,
  '42501', 'place_not_allowed', 'altri sposi: non usano le ricerche di un invito altrui'
);
select throws_ok(
  $$select * from private.place_search_daily$$,
  '42501', null, 'sposi: il contatore giornaliero non si legge'
);
select pg_temp.reset();

-- ---------------------------------------------------------------------------
-- "Invia a me" dall'anteprima: solo per chi vede l'invito, al massimo 5 l'ora
-- ---------------------------------------------------------------------------
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select is(public.claim_preview_email('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), true, 'sposi: mandano a sé l''anteprima');
select public.claim_preview_email('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') from generate_series(1, 4);
select throws_ok(
  $$select public.claim_preview_email('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'P0001', 'email_limit', 'sposi: al massimo 5 anteprime l''ora'
);
select throws_ok('select * from email_log', '42501', null, 'sposi: il registro delle email non si legge');
select pg_temp.reset();
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select throws_ok(
  $$select public.claim_preview_email('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  '42501', 'email_not_allowed', 'altri sposi: non mandano l''anteprima di un invito altrui'
);
select lives_ok(
  $$select public.claim_preview_email('cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  'sposi del planner: mandano a sé l''anteprima del loro invito'
);
select pg_temp.reset();

-- ---------------------------------------------------------------------------
-- Admin: senza 2FA nulla, con 2FA il backoffice ma mai gli ospiti
-- ---------------------------------------------------------------------------
select pg_temp.as_user('55555555-5555-5555-5555-555555555555', 'aal1');
select is((select count(*)::int from gift_codes), 0, 'admin senza 2FA: non vede i codici regalo');
select is((select count(*)::int from invitations), 0, 'admin senza 2FA: non vede gli inviti');
select pg_temp.reset();

select pg_temp.as_user('55555555-5555-5555-5555-555555555555', 'aal2');
select is((select count(*)::int from gift_codes), 1, 'admin con 2FA: vede i codici regalo');
select is((select count(*)::int from waitlist_entries), 1, 'admin con 2FA: vede la lista d''attesa');
select is((select count(*)::int from guests), 0, 'admin con 2FA: NON vede gli ospiti');
select lives_ok(
  $$update studios set partner_credits = 12 where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'admin con 2FA: assegna crediti partner'
);
select pg_temp.reset();

select * from finish();
rollback;
