-- Test del lancio: link regalo, lista d'attesa, pareri, cambio busta.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(19);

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

delete from waitlist_entries;
select throws_ok($$select my_gift_link()$$, '42501', 'not_signed_in', 'link regalo: serve l''accesso');

-- Giulia e Marco (sposi)
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
create temp table mine as select * from my_gift_link();
select matches((select code from mine), '^[a-z0-9]{4,20}$', 'link regalo: codice nel formato della landing');
select is((select code from my_gift_link()), (select code from mine), 'link regalo: resta lo stesso');
select is((select waitlisted from mine), false, 'lista: non ancora iscritti');
select throws_ok($$insert into referral_codes (user_id, code) values ('11111111-1111-1111-1111-111111111111', 'giulia7k')$$, '42501', null, 'link regalo: il codice non si sceglie');
select throws_ok($$select join_waitlist('Giulia', 6, 2027, 'it', false)$$, '22023', 'consent_required', 'lista: serve il consenso');
select is(join_waitlist('Giulia', 6, 2027, 'it', true), (select code from mine), 'lista: iscritti con lo stesso codice');
select lives_ok($$select join_waitlist('Giulia', 6, 2027, 'it', true)$$, 'lista: iscriversi due volte non dà errore');
select is((select count(*)::int from waitlist_entries), 0, 'lista: gli sposi non la leggono');
select is((select waitlisted from my_gift_link()), true, 'lista: ora risultano iscritti');
select pg_temp.reset();

insert into waitlist_entries (email, referred_by, confirmed_at) select 'amica@unfold.test', code, now() from mine;
insert into waitlist_entries (email, referred_by) select 'forse@unfold.test', code from mine;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select is((select friends from my_gift_link()), 1, 'link regalo: contano solo le coppie confermate');

-- Cambio busta
select throws_ok($$update invitations set template_id = 'santorini' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$, '42501', null, 'busta: non si cambia direttamente');
select pg_temp.reset();
insert into invitations (id, owner_id, product, tier, template_id, content, languages, parent_invitation_id) values
  ('dddddddd-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'save_the_date', 'complete', 'madreperla-std', '{"template":"madreperla-std"}', '{it}', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  ('dddddddd-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'save_the_date_popup', 'complete', 'madreperla-popup', '{"template":"madreperla-popup"}', '{it}', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select throws_ok($$select change_envelope('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'santorini', '{"template":"zagara"}')$$, '22023', 'envelope_mismatch', 'busta: i contenuti sono della collezione scelta');
select lives_ok($$select change_envelope('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'santorini', '{"template":"santorini"}',
  '[{"id":"dddddddd-0000-0000-0000-000000000001","template":"santorini-std","content":{"template":"santorini-std","mio":1}}]')$$, 'busta: libera in bozza');
select results_eq($$select template_id, content ->> 'mio' from invitations where parent_invitation_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  $$values ('santorini-std', '1')$$, 'busta: il Save the Date segue con le sue modifiche, il Pop-Up che non c''è si toglie');
select pg_temp.reset();
update invitations set published_at = now() - interval '6 days' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select lives_ok($$select change_envelope('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'madreperla', '{"template":"madreperla"}')$$, 'busta: gratis entro 7 giorni');
select pg_temp.reset();
update invitations set published_at = now() - interval '8 days' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select throws_ok($$select change_envelope('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'santorini', '{"template":"santorini"}')$$, 'P0001', 'envelope_window_closed', 'busta: dopo 7 giorni no');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select throws_ok($$select change_envelope('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'santorini', '{"template":"santorini"}')$$, '42501', 'envelope_not_allowed', 'busta: non quella di altri');
select is((select count(*)::int from referral_codes), 0, 'link regalo: non si vede quello di altri');
select pg_temp.reset();

select * from finish();
rollback;
