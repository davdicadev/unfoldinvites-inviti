begin;
select plan(15);
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;
insert into auth.users (id, email) values ('99999999-0000-0000-0000-000000000001', 'via@unfold.test'), ('99999999-0000-0000-0000-000000000002', 'altri@unfold.test');
insert into invitations (id, owner_id, template_id, content, slug, published_slug) values ('99999999-aaaa-0000-0000-000000000001', '99999999-0000-0000-0000-000000000001', 'madreperla', '{"template":"madreperla"}', 'da-cancellare', null);
update invitations set published_slug = 'da-cancellare' where id = '99999999-aaaa-0000-0000-000000000001';
insert into invitations (id, owner_id, product, template_id, content, parent_invitation_id) values ('99999999-aaaa-0000-0000-000000000002', '99999999-0000-0000-0000-000000000001', 'save_the_date', 'madreperla-std', '{"template":"madreperla-std"}', '99999999-aaaa-0000-0000-000000000001');
insert into guests (invitation_id, household_name, people_count, invited_days) values ('99999999-aaaa-0000-0000-000000000001', 'Zia', 2, '{0}');
insert into gift_codes (code, source, expires_at, used_by, used_at, invitation_id) values ('UNFOLD-VIAVIA', 'referral', now() + interval '1 day', '99999999-0000-0000-0000-000000000001', now(), '99999999-aaaa-0000-0000-000000000001');

select pg_temp.as_user('99999999-0000-0000-0000-000000000002');
select throws_ok($$select * from invitation_files('99999999-aaaa-0000-0000-000000000001')$$, '42501', 'delete_not_allowed', 'altri: niente elenco dei file');
select throws_ok($$select delete_invitation('99999999-aaaa-0000-0000-000000000001')$$, '42501', 'delete_not_allowed', 'altri: niente cancellazione');
select throws_ok($$select delete_invitation('cccccccc-cccc-cccc-cccc-cccccccccccc')$$, '42501', 'delete_not_allowed', 'inviti di uno studio: no');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select throws_ok($$select delete_invitation('cccccccc-cccc-cccc-cccc-cccccccccccc')$$, '42501', 'delete_not_allowed', 'gli sposi non cancellano l''invito del planner');
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select throws_ok($$select delete_invitation('cccccccc-cccc-cccc-cccc-cccccccccccc')$$, '42501', 'delete_not_allowed', 'un collaboratore non cancella');
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select throws_ok($$select delete_account()$$, 'P0001', 'account_studio', 'titolare di uno studio: passa dall''assistenza');

select pg_temp.as_user('99999999-0000-0000-0000-000000000001');
select results_eq($$select slugs from invitation_files('99999999-aaaa-0000-0000-000000000001') where id = '99999999-aaaa-0000-0000-000000000001'$$, $$values (array['da-cancellare'])$$, 'i file: indirizzi avuti online');
select throws_ok($$select delete_account()$$, 'P0001', 'account_invitations', 'prima gli inviti, poi l''account');
select lives_ok($$select delete_invitation('99999999-aaaa-0000-0000-000000000001')$$, 'gli sposi cancellano il loro invito');
select lives_ok($$select delete_account()$$, 'e poi l''account');
reset role;
select is((select count(*)::int from invitations where owner_id = '99999999-0000-0000-0000-000000000001') + (select count(*)::int from guests where household_name = 'Zia' and invitation_id = '99999999-aaaa-0000-0000-000000000001'), 0, 'spariscono invito, Save the Date e invitati');
select is((select count(*)::int from auth.users where id = '99999999-0000-0000-0000-000000000001') + (select count(*)::int from profiles where id = '99999999-0000-0000-0000-000000000001'), 0, 'spariscono accesso e profilo');
select is((select used_at is not null and used_by is null from gift_codes where code = 'UNFOLD-VIAVIA') and exists (select 1 from private.published_slugs where slug = 'da-cancellare'), true, 'il codice resta usato e l''indirizzo occupato');
select is((select count(*)::int from deleted_accounts), 1, 'storico: resta una riga, senza dati personali');
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select is((select count(*)::int from deleted_accounts), 0, 'storico: gli sposi non lo vedono');
reset role;
select * from finish();
rollback;
