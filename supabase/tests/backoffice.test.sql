-- Test del backoffice: candidature, recensioni, inviti ritirati, statistiche, registro.
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

\set admin  '\'11111111-1111-4111-8111-111111111111\''
\set collab '\'22222222-2222-4222-8222-222222222222\''
\set giulia '\'33333333-3333-4333-8333-333333333333\''
\set anna   '\'44444444-4444-4444-8444-444444444444\''
\set inv_g  '\'aaaaaaaa-0000-4000-8000-000000000001\''
\set inv_a  '\'aaaaaaaa-0000-4000-8000-000000000002\''

-- ===== Candidature dal sito (anche senza account) =====
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(public.submit_application('Sara e Tommaso', 'Sara@Esempio.test', (current_date + 300), 'Langhe', 90, 'madreperla', 'Ciao!'), 'ok', 'una coppia si candida');
select is(public.submit_application('Sara e Tommaso', 'sara@esempio.test', null, null, null, null, null), 'ok', 'la seconda volta risponde ok, senza rivelare nulla');
select is(public.submit_application('Al', 'x@esempio.test', null, null, null, null, null), 'invalid', 'nomi troppo corti');
select is(public.submit_application('Ada e Leo', 'ada@esempio.test', current_date - 1, null, null, null, null), 'invalid', 'data nel passato');
select throws_ok($$select * from public.applications$$, '42501', null, 'chi si candida non legge le candidature');

reset role;
select is((select count(*)::int from public.applications where email = 'sara@esempio.test'), 1, 'una sola candidatura aperta per email');
select isnt((select consent_at from public.applications where email = 'sara@esempio.test'), null, 'il consenso è registrato');

-- ===== Approvazione =====
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);
select throws_ok(format($$select public.approve_application(%L)$$, (select id from public.applications where email = 'sara@esempio.test')),
  '42501', null, 'un cliente non approva');

select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:collab::text)), true);
select is((select public.approve_application((select id from public.applications where email = 'sara@esempio.test')) ->> 'ok'), 'true',
  'una collaboratrice verificata approva');
select is((select public.approve_application((select id from public.applications where email = 'sara@esempio.test')) ->> 'reason'), 'alreadyReviewed',
  'non si approva due volte');
select is((select string_agg(g.product::text, ',' order by g.product) from public.gift_codes g
  join public.applications a on g.code in (a.invitation_code, a.std_code) where a.email = 'sara@esempio.test'),
  'invitation,save_the_date', 'due codici: invito e Save the Date');
select throws_ok($$update public.applications set status = 'new'$$, '42501', null, 'lo stato cambia solo con le funzioni');
select throws_ok($$insert into public.gift_codes (code, product) values ('UNF-ABCD-EFGH', 'invitation')$$, '42501', null,
  'una collaboratrice non crea codici a mano');

-- ===== Recensioni =====
reset role;
delete from public.reviews;
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);
select throws_ok(format($$insert into public.reviews (invitation_id, body, rating, display_name) values (%L, 'Bello', 5, 'Anna e Luca')$$, :inv_a),
  '42501', null, 'non si recensisce una bozza');
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:giulia::text)), true);
select lives_ok(format($$insert into public.reviews (invitation_id, body, rating, display_name) values (%L, 'Bellissimo', 5, 'Giulia e Marco')$$, :inv_g),
  'la coppia recensisce il suo invito pubblicato');
select throws_ok(format($$insert into public.reviews (invitation_id, body, rating, display_name) values (%L, 'Di nuovo', 4, 'Giulia e Marco')$$, :inv_g),
  '23505', null, 'una sola recensione per invito');
select throws_ok(format($$insert into public.reviews (invitation_id, body, video_path, display_name) values (%L, 'x', '%s/v.mp4', 'G')$$, :inv_g, :anna),
  '42501', null, 'il video deve stare nella cartella della coppia');
select is_empty($$update public.reviews set status = 'approved' returning id$$, 'la coppia non approva la sua recensione');

select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:collab::text)), true);
select throws_ok($$update public.reviews set featured_at = now()$$, '23514', null, 'in home solo se approvata');
select lives_ok($$update public.reviews set status = 'approved', approved_at = now(), featured_at = now()$$, 'lo staff la pubblica e la mette in home');
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.reviews where featured_at is not null), 1, 'la recensione in home è pubblica');

-- ===== Inviti ritirati =====
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:collab::text)), true);
select throws_ok(format($$select public.admin_set_invitation_suspended(%L, true, 'prova')$$, :inv_g), '42501', null, 'solo l''admin ritira un invito');
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:admin::text)), true);
select is((select public.admin_set_invitation_suspended(:inv_g, true, 'richiesta della coppia') ->> 'ok'), 'true', 'l''admin ritira l''invito');
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:giulia::text)), true);
select is((select public.republish_invitation(:inv_g) ->> 'reason'), 'suspended', 'la coppia non lo ripubblica finché è ritirato');

-- ===== Statistiche =====
select lives_ok($$select public.track_invitation_step('aaaaaaaa-0000-4000-8000-000000000002', 'foto')$$, 'passo di una bozza altrui: ignorato');
select throws_ok($$select * from public.admin_funnel(30)$$, '42501', null, 'le statistiche le vede solo lo staff');

-- ===== Registro =====
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:collab::text)), true);
select ok((select count(*) from public.audit_log where action = 'application.approved') = 1, 'lo staff legge il registro');

select * from finish();
rollback;
