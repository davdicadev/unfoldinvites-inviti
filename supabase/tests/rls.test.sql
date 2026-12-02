-- Test dei permessi (RLS). Si lanciano con: npm run db:test
-- Ogni blocco si "presenta" come un utente diverso impostando ruolo e token finto.
begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

-- Utenti del seed
\set admin    '\'11111111-1111-4111-8111-111111111111\''
\set collab   '\'22222222-2222-4222-8222-222222222222\''
\set giulia   '\'33333333-3333-4333-8333-333333333333\''
\set anna     '\'44444444-4444-4444-8444-444444444444\''
\set inv_g    '\'aaaaaaaa-0000-4000-8000-000000000001\''
\set inv_a    '\'aaaaaaaa-0000-4000-8000-000000000002\''

-- ===== Struttura =====
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0, 'RLS attiva su tutte le tabelle di public');

-- ===== Visitatore anonimo =====
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select throws_ok('select * from public.invitations', '42501', null, 'anonimo: non legge gli inviti');
select throws_ok('select * from public.profiles', '42501', null, 'anonimo: non legge i profili');
select is((select count(*)::int from public.templates), 2, 'anonimo: vede solo i template visibili');
select throws_ok($$insert into public.applications (names, email) values ('Bot', 'bot@esempio.test')$$,
  '42501', null, 'anonimo: non inserisce candidature senza passare dal server');
select is((select count(*)::int from public.reviews), 1, 'anonimo: vede solo le recensioni approvate');

-- ===== Cliente: Anna =====
reset role;
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);

select is((select count(*)::int from public.invitations), 1, 'cliente: vede solo i suoi inviti');
select is((select id::text from public.invitations), :inv_a, 'cliente: l''invito visibile è il suo');
select is_empty(format($$update public.invitations set content = '{}' where id = %L returning id$$, :inv_g),
  'cliente: non modifica gli inviti degli altri');
select throws_ok(format($$update public.invitations set status = 'published' where id = %L$$, :inv_a),
  '42501', null, 'cliente: non pubblica da solo cambiando lo stato');
select throws_ok($$insert into public.invitations (template_id, tier, status) values ('madreperla', 'essential', 'published')$$,
  '42501', null, 'cliente: non crea inviti già pubblicati');
select lives_ok($$insert into public.invitations (template_id, tier) values ('madreperla', 'complete')$$,
  'cliente: crea una bozza');
select is((select count(*)::int from public.invitations where owner_id = auth.uid()), 2,
  'cliente: la bozza nuova è sua');
select throws_ok(format($$update public.invitations set slug = 'admin' where id = %L$$, :inv_a),
  '23514', 'Questo link è riservato', 'cliente: non usa uno slug riservato');
select throws_ok($$update public.profiles set role = 'admin' where id = auth.uid()$$,
  '42501', null, 'cliente: non si promuove admin');
select lives_ok($$update public.profiles set display_name = 'Anna & Luca' where id = auth.uid()$$,
  'cliente: cambia il proprio nome');
select is((select count(*)::int from public.profiles), 1, 'cliente: vede solo il proprio profilo');
select is_empty('select * from public.gift_codes', 'cliente: non vede i codici regalo');
select is_empty('select * from public.applications', 'cliente: non vede le candidature');
select throws_ok(format($$select public.admin_set_role(%L, 'admin')$$, :giulia),
  '42501', null, 'cliente: non cambia i ruoli');

-- ===== Cliente: Giulia, invito pubblicato =====
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:giulia::text)), true);
select throws_ok(format($$update public.invitations set tier = 'essential' where id = %L$$, :inv_g),
  '42501', null, 'cliente: dopo la pubblicazione la versione non cambia');
select lives_ok(format($$update public.invitations set template_id = 'inchiostro-di-lago' where id = %L$$, :inv_g),
  'cliente: cambia busta nei primi 7 giorni');
select is_empty(format($$delete from public.invitations where id = %L returning id$$, :inv_g),
  'cliente: un invito pubblicato non si elimina');

-- ===== Admin senza verifica in due passaggi =====
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:admin::text)), true);
select is((select count(*)::int from public.invitations), 0, 'admin senza 2FA: non vede gli inviti dei clienti');
select is_empty('select * from public.gift_codes', 'admin senza 2FA: non vede i codici');
select throws_ok(format($$select public.admin_set_role(%L, 'collaborator')$$, :anna),
  '42501', null, 'admin senza 2FA: non cambia i ruoli');

-- ===== Collaboratrice con 2FA =====
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:collab::text)), true);
select is((select count(*)::int from public.invitations), 3, 'collaboratrice con 2FA: vede tutti gli inviti');
select throws_ok($$insert into public.gift_codes (code, product, tier) values ('UNF-AAAA-BBBB', 'invitation', 'complete')$$,
  '42501', null, 'collaboratrice: non crea codici regalo');

-- ===== Admin con 2FA =====
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:admin::text)), true);
select is((select count(*)::int from public.gift_codes), 11, 'admin con 2FA: vede i codici');
select lives_ok(format($$select public.admin_set_role(%L, 'collaborator')$$, :anna), 'admin con 2FA: cambia un ruolo');
select is((select count(*)::int from public.audit_log where action = 'profile.role_changed'), 1,
  'il cambio di ruolo finisce nel registro');
select throws_ok(format($$select public.admin_set_role(%L, 'customer')$$, :admin),
  '42501', null, 'admin: non cambia il proprio ruolo');

-- ===== Registro in sola aggiunta, anche per il proprietario del database =====
reset role;
select throws_ok('delete from public.audit_log', '42501', null, 'il registro non si cancella');

select * from finish();
rollback;
