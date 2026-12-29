-- Test del backoffice: solo admin con verifica in due passaggi recente.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(24);

create function pg_temp.as_user(p_id uuid, p_totp_age interval default null) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated', 'aal', case when p_totp_age is null then 'aal1' else 'aal2' end,
    'amr', case when p_totp_age is null then '[]'::json else json_build_array(json_build_object('method', 'totp', 'timestamp', extract(epoch from now() - p_totp_age)::bigint)) end)::text, true);
end;
$$;
create function pg_temp.reset() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

delete from waitlist_entries;
delete from gift_codes;
insert into waitlist_entries (id, email, name, wedding_month, wedding_year, ref_code, referred_by, confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'elena@unfold.test', 'Elena', 9, 2027, 'elena7k', null, now()),
  ('00000000-0000-0000-0000-0000000000a2', 'sofia@unfold.test', 'Sofia', 5, 2027, 'sofia7k', 'elena7k', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'attesa@unfold.test', 'Attesa', 1, 2027, null, null, null);

-- Coppia e admin senza seconda verifica, o con una verifica vecchia
select pg_temp.as_user('11111111-1111-1111-1111-111111111111', '1 minute');
select throws_ok('select admin_overview()', '42501', 'admin_only', 'una coppia non apre la panoramica');
select throws_ok($$select * from admin_waitlist(false, '', 10, 0)$$, '42501', 'admin_only', 'una coppia non legge la lista');
select throws_ok($$select admin_create_codes('complete', 'waitlist', 1, current_date + 30, null)$$, '42501', 'admin_only', 'una coppia non crea codici');
select throws_ok($$select admin_assign_code('00000000-0000-0000-0000-0000000000a1')$$, '42501', 'admin_only', 'una coppia non si assegna un codice');
select throws_ok($$select admin_sync_waitlist('[]')$$, '42501', 'admin_only', 'una coppia non scrive nella lista');
select throws_ok($$select * from admin_invitations('all', '', 10, 0)$$, '42501', 'admin_only', 'una coppia non vede gli inviti di tutti');
select pg_temp.as_user('55555555-5555-5555-5555-555555555555');
select throws_ok('select admin_overview()', '42501', 'admin_only', 'admin con la sola email: niente');
select pg_temp.as_user('55555555-5555-5555-5555-555555555555', '9 hours');
select throws_ok('select admin_overview()', '42501', 'admin_only', 'admin: dopo 8 ore la verifica si ripete');

select pg_temp.as_user('55555555-5555-5555-5555-555555555555', '1 hour');
select is((admin_overview() ->> 'signups')::int, 2, 'panoramica: solo iscritti confermati');
select is((admin_overview() ->> 'thisWeek')::int, 2, 'panoramica: iscritti della settimana');
select results_eq($$select name, friends, draft from admin_waitlist(true, '', 10, 0)$$, $$values ('Sofia', 0, 'none'), ('Elena', 1, 'none')$$, 'coda: per data del matrimonio, con gli amici portati');
select is((select referrer from admin_referrals()), 'Elena', 'referral: chi ha portato chi');

select throws_ok($$insert into gift_codes (code, source, expires_at) values ('UNFOLD-AAAA', 'waitlist', now() + interval '1 day')$$, '42501', null, 'codici: non si inseriscono a mano');
create temp table made as select c from admin_create_codes('essential', 'partner', 3, current_date + 30, 'Fiera') c;
select is((select count(distinct c)::int from made where c ~ '^UNFOLD-[A-HJ-NP-Z2-9]{8}$'), 3, 'codici: formato giusto e tutti diversi');
create temp table sent as select * from admin_assign_code('00000000-0000-0000-0000-0000000000a2');
select is((select source::text from gift_codes where code = (select code from sent)), 'referral', 'assegna: chi arriva da un link regalo ha un codice referral');
select is((select code from admin_assign_code('00000000-0000-0000-0000-0000000000a2')), (select code from sent), 'assegna: rimandare non crea un altro codice');
select results_eq($$select name from admin_waitlist(true, '', 10, 0)$$, $$values ('Elena')$$, 'coda: chi ha il codice esce');
select throws_ok($$select * from admin_assign_code('00000000-0000-0000-0000-0000000000a3')$$, 'P0001', 'entry_not_found', 'assegna: solo a chi ha confermato');
select lives_ok($$select admin_revoke_code((select id from gift_codes where code = (select code from sent)))$$, 'revoca');
select is((select count(*)::int from admin_waitlist(true, '', 10, 0)), 2, 'revoca: la coppia torna in coda');

select is(admin_sync_waitlist('[{"email":"ELENA@unfold.test","year":2028},{"email":"nuova@unfold.test","name":"Nuova","ref_code":"nuova7k","locale":"en"}]'), 2, 'Brevo: aggiorna e aggiunge');
select results_eq($$select name, wedding_month::int, wedding_year::int from waitlist_entries where email = 'elena@unfold.test'$$, $$values ('Elena', 9, 2028)$$, 'Brevo: non cancella quello che manca');
select ok((select count(*) from audit_log where actor_id = '55555555-5555-5555-5555-555555555555') >= 5, 'registro: ogni azione è scritta');
select is((select count(*)::int from admin_invitations('all', '', 10, 0) where couple like '%Giulia%'), (select count(*)::int from invitations where product = 'invitation' and content #>> '{couple,partner1}' = 'Giulia'), 'inviti: elenco');
select pg_temp.reset();
select * from finish();
rollback;
