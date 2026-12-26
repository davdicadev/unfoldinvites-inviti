-- Codice regalo e pubblicazione (migrazione 20261226100000_publish.sql), sui dati di seed.sql.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(21);

create function pg_temp.as_user(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated', 'aal', 'aal1')::text, true);
end;
$$;
create function pg_temp.reset() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

-- Codici di prova: uno scaduto, uno revocato, uno Essential, uno per il Save the Date.
insert into gift_codes (code, source, expires_at) values ('UNFOLD-SCADUTO', 'waitlist', now() - interval '1 day');
insert into gift_codes (code, source, expires_at, revoked_at) values ('UNFOLD-REVOCATO', 'waitlist', now() + interval '1 day', now());
insert into gift_codes (code, source, tier, expires_at) values ('UNFOLD-ESSENZA', 'referral', 'essential', now() + interval '1 day');
insert into gift_codes (code, source, product, expires_at) values ('UNFOLD-STD1', 'partner', 'save_the_date', now() + interval '1 day');
update invitations set tier = 'essential' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

-- ---------------------------------------------------------------------------
-- Chi non è il proprietario non può usare codici sull'invito
-- ---------------------------------------------------------------------------
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select throws_ok($$select * from check_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-PROVA1')$$,
  '42501', null, 'un altro utente: non può verificare codici sull''invito');
select throws_ok($$select redeem_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-PROVA1')$$,
  '42501', null, 'un altro utente: non può usare codici sull''invito');
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select throws_ok($$select redeem_gift_code('cccccccc-cccc-cccc-cccc-cccccccccccc', 'UNFOLD-PROVA1')$$,
  '42501', null, 'planner: i codici regalo valgono solo per gli inviti degli sposi');

-- ---------------------------------------------------------------------------
-- Sposi: esiti della verifica
-- ---------------------------------------------------------------------------
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select is((select status from check_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', ' unfold-prova1 ')), 'valid',
  'verifica: codice valido, anche in minuscolo e con spazi');
select is((select source::text from check_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-PROVA1')), 'waitlist',
  'verifica: dice da dove arriva il regalo');
select is((select status from check_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-NONCE')), 'unknown', 'verifica: codice inesistente');
select is((select status from check_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-REVOCATO')), 'unknown', 'verifica: codice revocato');
select is((select status from check_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-SCADUTO')), 'expired', 'verifica: codice scaduto');
select is((select status from check_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-STD1')), 'wrong_product', 'verifica: codice di un altro prodotto');
select is((select used_at from gift_codes where code = 'UNFOLD-PROVA1'), null, 'verifica: il codice non si consuma');
select throws_ok('select * from private.gift_code_attempts', '42501', null, 'sposi: niente accesso ai tentativi');

-- La pubblicazione richiede lo sblocco
select throws_ok($$select mark_published('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'giulia-e-marco')$$,
  'P0001', 'publish_locked', 'pubblicazione: non prima del codice');

-- ---------------------------------------------------------------------------
-- Uso del codice
-- ---------------------------------------------------------------------------
select is(redeem_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-PROVA1'), 'valid', 'uso: codice valido, invito sbloccato');
select isnt((select unlocked_at from invitations where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), null, 'uso: unlocked_at scritto');
select is((select tier::text from invitations where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 'complete', 'uso: il codice Complete porta la bozza a Complete');
select throws_ok($$select redeem_gift_code('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'UNFOLD-ESSENZA')$$,
  'P0001', 'already_unlocked', 'uso: un invito già sbloccato non consuma un altro codice');

select throws_ok($$select mark_published('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'altro-indirizzo')$$,
  'P0001', 'publish_slug_changed', 'pubblicazione: solo con l''indirizzo attuale');
select lives_ok($$select mark_published('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'giulia-e-marco')$$, 'pubblicazione: riuscita');
select results_eq(
  $$select status::text, published_slug, publish_count, expires_at::date from invitations where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  $$values ('published', 'giulia-e-marco', 1, date '2028-06-12')$$,
  'pubblicazione: online, con l''indirizzo, fino a 12 mesi dopo il matrimonio'
);
select pg_temp.reset();

-- Un codice usato non vale per altri, e non dice di chi è
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
insert into invitations (owner_id, template_id, days, content) values ('44444444-4444-4444-4444-444444444444', 'madreperla', '[]', '{}');
select is((select status from check_gift_code((select id from invitations where owner_id = '44444444-4444-4444-4444-444444444444'), 'UNFOLD-PROVA1')),
  'used', 'altri sposi: il codice risulta già usato');

-- Al massimo 10 tentativi l'ora (uno già fatto qui sopra)
select throws_ok(
  $q$do $d$ begin for i in 1..10 loop perform check_gift_code((select id from invitations where owner_id = '44444444-4444-4444-4444-444444444444'), 'UNFOLD-X' || i); end loop; end $d$$q$,
  'P0001', 'gift_code_limit', 'limite: oltre 10 tentativi l''ora si ferma'
);
select pg_temp.reset();

select * from finish();
rollback;
