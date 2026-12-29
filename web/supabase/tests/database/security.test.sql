-- Revisione di sicurezza: indirizzi già usati, tetti per persona, conservazione della lista invitati.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', 'aal1')::text, true);
end $$;
create function pg_temp.reset() returns void language plpgsql as $$
begin perform set_config('role', 'postgres', true); perform set_config('request.jwt.claims', '', true); end $$;

insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'sic1@unfold.test'),
  ('a0000000-0000-0000-0000-000000000002', 'sic2@unfold.test');
insert into invitations (id, owner_id, template_id, slug, unlocked_at) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'madreperla', 'sic-uno', now()),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000002', 'madreperla', 'sic-due', now());

-- Il primo pubblica, poi cambia indirizzo: il vecchio resta suo.
select pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
select lives_ok($$select mark_published('b0000000-0000-0000-0000-000000000001', 'sic-uno')$$, 'pubblica');
select lives_ok($$update invitations set slug = 'sic-uno-nuovo' where id = 'b0000000-0000-0000-0000-000000000001'$$, 'cambia indirizzo');
select pg_temp.reset();

select pg_temp.as_user('a0000000-0000-0000-0000-000000000002');
select is((select status from check_slugs('b0000000-0000-0000-0000-000000000002', array['sic-uno'])), 'taken', 'un indirizzo già andato online risulta occupato');
select throws_ok($$update invitations set slug = 'sic-uno' where id = 'b0000000-0000-0000-0000-000000000002'$$, '23505', 'slug_taken', 'nessun altro può prenderlo');
select pg_temp.reset();

select pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
select lives_ok($$update invitations set slug = 'sic-uno' where id = 'b0000000-0000-0000-0000-000000000001'$$, 'chi lo aveva può riprenderlo');

-- Bozze per persona
select lives_ok($$insert into invitations (template_id) select 'madreperla' from generate_series(1, 19)$$, 'fino a 20 inviti a persona');
select throws_ok($$insert into invitations (template_id) values ('madreperla')$$, 'P0001', 'invitations_limit', 'il ventunesimo no');

-- Assistente e traduzione
select lives_ok($$select claim_ai_attempt() from generate_series(1, 60)$$, '60 richieste al giorno a persona');
select throws_ok($$select claim_ai_attempt()$$, 'P0001', 'ai_daily_limit', 'la sessantunesima no');
select throws_ok($$select * from private.ai_attempts$$, '42501', null, 'il contatore non si legge');
select throws_ok($$update invitations set content = jsonb_build_object('x', (select string_agg(md5(n::text), '') from generate_series(1, 20000) n)) where id = 'b0000000-0000-0000-0000-000000000001'$$, '23514', null, 'contenuti troppo grandi rifiutati dal database');
select pg_temp.reset();

-- Lista invitati: via 90 giorni dopo la festa
update invitations set event_date = current_date - 100 where id = 'b0000000-0000-0000-0000-000000000001';
update invitations set event_date = current_date - 30 where id = 'b0000000-0000-0000-0000-000000000002';
insert into guests (invitation_id, household_name, people_count, invited_days) values
  ('b0000000-0000-0000-0000-000000000001', 'Vecchi', 2, '{1}'), ('b0000000-0000-0000-0000-000000000002', 'Recenti', 2, '{1}');
do $$ begin execute (select command from cron.job where jobname = 'guests-retention'); end $$;
select is((select count(*)::int from guests where household_name = 'Vecchi'), 0, 'lista cancellata 90 giorni dopo la festa');
select is((select count(*)::int from guests where household_name = 'Recenti'), 1, 'quella recente resta');

reset role;
insert into invitations (id, owner_id, product, tier, template_id, content) select '99999999-eeee-0000-0000-000000000001', owner_id, 'invitation', 'essential', template_id, content from invitations where product = 'invitation' limit 1;
select throws_ok($$insert into guests (invitation_id, household_name, people_count, invited_days) values ('99999999-eeee-0000-0000-000000000001', 'Zia', 2, '{1}')$$, 'P0001', 'guests_complete_only', 'lista invitati: solo nel Complete, anche nel database');
select * from finish();
rollback;
