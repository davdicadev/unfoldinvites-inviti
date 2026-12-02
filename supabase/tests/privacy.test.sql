-- Test della conservazione dei dati: bozze mai pubblicate, candidature, permessi.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

\set anna   '\'44444444-4444-4444-8444-444444444444\''
\set giulia '\'33333333-3333-4333-8333-333333333333\''
\set inv_a  '\'aaaaaaaa-0000-4000-8000-000000000002\''

-- La bozza di Anna è ferma da un anno (senza far scattare il trigger di updated_at).
set local session_replication_role = replica;
update public.invitations set updated_at = now() - interval '11 months 2 days' where id = :inv_a;
update public.applications set created_at = now() - interval '7 months' where email = 'chiara.ben@esempio.test';
set local session_replication_role = origin;

set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);
select throws_ok($$select * from public.privacy_drafts_to_warn()$$, '42501', null, 'un cliente non vede la lista delle bozze da avvisare');
select throws_ok($$select * from public.draft_deletion_notices$$, '42501', null, 'gli avvisi li vede solo il server');

reset role;
set local role service_role;
select is((select count(*)::int from public.privacy_drafts_to_warn() where invitation_id = :inv_a), 1, 'la bozza ferma da 11 mesi va avvisata');
select is((select email from public.privacy_drafts_to_warn() where invitation_id = :inv_a), 'anna.luca@esempio.test', 'all''email della coppia');
select is((select count(*)::int from public.privacy_drafts_to_warn() where invitation_id = 'aaaaaaaa-0000-4000-8000-000000000001'), 0, 'un invito pubblicato non si avvisa');

insert into public.draft_deletion_notices (invitation_id, warned_at, delete_after) values (:inv_a, now() - interval '31 days', now() - interval '1 day');
select is((select count(*)::int from public.privacy_drafts_to_warn() where invitation_id = :inv_a), 0, 'avvisata una volta sola');
select is((select count(*)::int from public.privacy_drafts_to_delete() where invitation_id = :inv_a), 1, 'avvisata e scaduta: da cancellare');

-- La coppia apre la bozza: si tiene.
reset role;
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:giulia::text)), true);
select is((select public.keep_draft(:inv_a)), false, 'solo il proprietario può tenere la bozza');
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);
select is((select public.keep_draft(:inv_a)), true, 'la coppia apre la bozza e la tiene');
reset role;
set local role service_role;
select is((select count(*)::int from public.privacy_drafts_to_delete() where invitation_id = :inv_a), 0, 'non si cancella più');
select is((select count(*)::int from public.privacy_drafts_to_warn() where invitation_id = :inv_a), 0, 'e il conto dei 12 mesi riparte');

-- Candidature: la non valutata di 7 mesi fa va, le altre restano.
select is((select public.privacy_purge_applications()), 1, 'cancellata la candidatura vecchia di 7 mesi');
select is((select count(*)::int from public.applications), 2, 'le altre restano');

-- Eliminare un account con azioni nel registro: la voce resta, senza la persona.
reset role;
select lives_ok($$delete from auth.users where id = '33333333-3333-4333-8333-333333333333'$$, 'un account con codici usati e azioni registrate si può eliminare');
select isnt((select used_at from public.gift_codes where code = 'UNF-7K2M-Q9XA'), null, 'il suo codice resta usato');
select throws_ok($$update public.audit_log set action = 'altro'$$, '42501', null, 'il registro resta in sola aggiunta');
select throws_ok($$delete from public.audit_log$$, '42501', null, 'e non si cancella');

select * from finish();
rollback;
