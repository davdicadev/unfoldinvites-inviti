begin;
select plan(61);

create function pg_temp.login(p_user uuid, p_email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated', 'email', p_email, 'aal', 'aal1')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.login_admin() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', '55555555-5555-5555-5555-555555555555', 'role', 'authenticated', 'email', 'admin@unfold.test', 'aal', 'aal2',
    'amr', json_build_array(json_build_object('method', 'totp', 'timestamp', extract(epoch from now())::bigint)))::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
\set studio '''aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'''
\set inv '''cccccccc-cccc-cccc-cccc-cccccccccccc'''
\set atelier '''22222222-2222-2222-2222-222222222222'''
create temp table h as select encode(sha256('token-di-prova-abcdefghij'), 'hex') as good, encode(sha256('altro-token-abcdefghijkl'), 'hex') as other;
grant select on h to anon, authenticated;

-- Invio per l'approvazione ---------------------------------------------------
select pg_temp.login(:atelier, 'atelier@unfold.test');
select is(guest_access(:inv), 'studio', 'studio: gestisce gli ospiti');
select throws_ok(format('select studio_unlock(%L)', :inv), 'P0001', 'not_approved', 'studio: niente pubblicazione senza approvazione');
select throws_ok(format('select mark_published(%L, ''chiara-e-luca'')', :inv), 'P0001', 'publish_locked', 'studio: non si pubblica un invito bloccato');
select throws_ok($$select * from studio_send_review((select id from invitation_access limit 1), 'corto', false)$$, '22023', null, 'l''impronta del link è controllata');
select is((select email from studio_send_review((select id from invitation_access where invitation_id = :inv), (select good from h), false)), 'chiara.luca@unfold.test', 'studio: invia il link agli sposi');
select is((select count(*)::int from invitation_access where token_hash = 'token-di-prova-abcdefghij'), 0, 'nel database c''è solo l''impronta');

-- Senza account -------------------------------------------------------------
reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(review_open('un-altro-codice-qualsiasi-1'), null, 'link sbagliato: niente');
select is(review_open('token-di-prova-abcdefghij', true) ->> 'invitation', :inv, 'link giusto: si vede l''invito');
select is(review_open('token-di-prova-abcdefghij') #>> '{studio,name}', 'Atelier del Lago', 'link giusto: si vede chi l''ha preparato');
select throws_ok('select * from invitations', '42501', null, 'senza account: niente tabelle');
select throws_ok($$select review_comment('un-altro-codice-qualsiasi-1', 'programma', 'ciao', null)$$, '42501', null, 'link sbagliato: niente commenti');
select is(review_comment('token-di-prova-abcdefghij', 'programma', 'Spostate il ballo', 'Luca'), 'atelier@unfold.test', 'commento: si avvisa lo studio');
select is(review_comment('token-di-prova-abcdefghij', 'luoghi', 'E il parcheggio?', null), null, 'commento dopo pochi minuti: niente seconda email');
select throws_ok($$select review_comment('token-di-prova-abcdefghij', 'x', '  ', null)$$, '23514', null, 'commento vuoto: no');
select is(private.review_invitation(), null, 'foto: senza intestazione niente');
select set_config('request.headers', '{"x-review-token":"token-di-prova-abcdefghij"}', true);
select is(private.review_invitation(), :inv::uuid, 'foto: con il codice si vedono quelle dell''invito');
select is(review_approve('token-di-prova-abcdefghij'), 'atelier@unfold.test', 'approvazione: si avvisa lo studio');
select is(review_approve('token-di-prova-abcdefghij'), null, 'approvazione: vale una volta sola');
select throws_ok($$select review_comment('token-di-prova-abcdefghij', 'x', 'tardi', null)$$, 'P0001', 'review_closed', 'dopo l''approvazione niente commenti');
select ok(review_open('token-di-prova-abcdefghij') ->> 'approvedAt' is not null, 'il link resta apribile e dice che è approvato');
reset role;
update invitation_access set token_expires_at = now() - interval '1 minute' where invitation_id = :inv;
set local role anon;
select is(review_open('token-di-prova-abcdefghij'), null, 'link scaduto: niente');
reset role;
select is((select opened_count from invitation_access where invitation_id = :inv), 1, 'si contano le aperture');
select is((select count(*)::int from approvals where invitation_id = :inv), 1, 'una approvazione registrata');

-- Pubblicazione --------------------------------------------------------------
select pg_temp.login('33333333-3333-3333-3333-333333333333', 'assistente@unfold.test');
select is(guest_access(:inv), 'studio_view', 'sola lettura: vede gli ospiti');
select throws_ok(format('select studio_unlock(%L)', :inv), '42501', null, 'sola lettura: non pubblica');
select throws_ok(format('select studio_set_couple(%L, ''x@y.it'', ''edit'')', :inv), '42501', null, 'sola lettura: non cambia gli sposi');
reset role;
select pg_temp.login(:atelier, 'atelier@unfold.test');
select is(invitation_context(:inv) ->> 'changed', 'false', 'invito uguale a quello approvato');
select lives_ok(format('select studio_unlock(%L)', :inv), 'studio: usa un invito partner');
select lives_ok(format('select studio_unlock(%L)', :inv), 'studio: una seconda volta non scala nulla');
select is((select partner_credits from studios), 9, 'un solo invito partner in meno');
select lives_ok(format('select mark_published(%L, ''chiara-e-luca'')', :inv), 'studio: pubblica');
select matches(studio_create_code(:studio), '^[A-Z0-9-]{8,}$', 'titolare: codice regalo per una coppia');
select is((select count(*)::int from gift_codes), 1, 'studio: vede solo i suoi codici');
select is((select sum(delta)::int from studio_credits), 8 - 10 + (select coalesce(sum(delta), 0)::int from studio_credits where reason = 'admin'), 'registro: un uso e un codice');
select throws_ok(format('insert into studio_credits (studio_id, delta, reason) values (%L, 50, ''admin'')', :studio), '42501', null, 'studio: il registro non si scrive');

-- Collaboratori ---------------------------------------------------------------
select throws_ok(format('insert into studio_members (studio_id, user_id, role) values (%L, ''11111111-1111-1111-1111-111111111111'', ''editor'')', :studio), '42501', null, 'titolare: non aggiunge persone senza il loro accesso');
select lives_ok(format('select studio_invite(%L, ''Giulia.Marco@unfold.test'', ''editor'')', :studio), 'titolare: invita un collaboratore');
select throws_ok(format('select studio_invite(%L, ''assistente@unfold.test'', ''editor'')', :studio), 'P0001', 'already_member', 'chi c''è già non si invita');
select is((select count(*)::int from studio_team(:studio)), 2, 'squadra: titolare e assistente');
reset role;

-- Sposi ----------------------------------------------------------------------
select pg_temp.login('44444444-4444-4444-4444-444444444444', 'chiara.luca@unfold.test');
select is(guest_access(:inv), 'couple_view', 'sposi: vedono le risposte');
select is(invitation_context(:inv) ->> 'role', 'couple_view', 'sposi: ruolo sull''invito');
select is(invitation_context('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), null, 'invito di altri: niente');
select is((select count(*)::int from my_studio_invitations()), 1, 'sposi: l''invito del planner è nella loro area');
select throws_ok(format('select mark_published(%L, ''chiara-e-luca'')', :inv), '42501', null, 'sposi: non pubblicano al posto dello studio');
select is((select count(*)::int from studio_team(:studio)), 0, 'sposi: niente squadra dello studio');
reset role;
select set_config('request.jwt.claims', '', true);
update invitations set replies_to = 'studio' where id = :inv;
update invitation_access set mode = 'edit' where invitation_id = :inv;
select pg_temp.login('44444444-4444-4444-4444-444444444444', 'chiara.luca@unfold.test');
select is(guest_access(:inv), null, 'risposte solo allo studio: gli sposi non le vedono');
select is((select count(*)::int from guests), 0, 'risposte solo allo studio: niente lista ospiti');
select lives_ok(format('update invitations set content = content || ''{"x":1}'' where id = %L', :inv), 'sposi in modifica: cambiano i contenuti');
select throws_ok(format('update invitations set replies_to = ''both'' where id = %L', :inv), '42501', null, 'sposi in modifica: non cambiano le scelte dello studio');
select throws_ok(format('select mark_published(%L, ''chiara-e-luca'')', :inv), '42501', null, 'sposi in modifica: non pubblicano');
reset role;

select pg_temp.login('11111111-1111-1111-1111-111111111111', 'giulia.marco@unfold.test');
select is(accept_studio_invites(), 1, 'collaboratore: entra al primo accesso');
select is(guest_access(:inv), 'studio', 'collaboratore editor: gestisce gli ospiti');
reset role;

-- Codice partner --------------------------------------------------------------
insert into waitlist_entries (email, ref_code, referred_by) values ('nuova@coppia.test', 'nuova77', 'atelierlago');
select is((select partner_credits from studios where id = :studio), 8, 'iscrizione non confermata: niente');
update waitlist_entries set confirmed_at = now() where email = 'nuova@coppia.test';
update waitlist_entries set confirmed_at = now() + interval '1 second' where email = 'nuova@coppia.test';
select is((select partner_credits from studios where id = :studio), 8, 'iscrizione confermata: nessun invito automatico');
select is((select count(*)::int from referrals where referrer_studio_id = :studio and status = 'confirmed'), 1, 'iscrizione confermata: la coppia si conta, una volta');

-- Backoffice -----------------------------------------------------------------
select pg_temp.login(:atelier, 'atelier@unfold.test');
select throws_ok('select * from admin_studios()', '42501', null, 'planner: niente elenco degli studi');
reset role;
select pg_temp.login_admin();
select lives_ok(format('select admin_suspend_studio(%L)', :studio), 'admin: sospende');
select is(invitation_context(:inv) ->> 'role', 'admin', 'admin: solo per ripubblicare');
select is(guest_access(:inv), null, 'admin: mai la lista degli ospiti');
reset role;
select pg_temp.login(:atelier, 'atelier@unfold.test');
select throws_ok(format('select studio_set_couple(%L, ''x@y.it'', ''edit'')', :inv), '42501', null, 'studio sospeso: legge soltanto');
reset role;
select pg_temp.login_admin();
select is(admin_approve_studio(:studio, 5, 'lagodicomo'), 'atelier@unfold.test', 'admin: approva con inviti e codice');
reset role;

select * from finish();
rollback;
