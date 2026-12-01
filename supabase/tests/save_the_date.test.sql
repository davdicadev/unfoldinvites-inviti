-- Test del Save the Date: prodotto a parte, scadenza al giorno delle nozze, prezzo con Complete.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

\set admin  '\'11111111-1111-4111-8111-111111111111\''
\set anna   '\'44444444-4444-4444-8444-444444444444\''
\set std    '\'bbbbbbbb-0000-4000-8000-000000000001\''

set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);

select throws_ok(format($$insert into public.invitations (product, tier, template_id, content, languages, event_date)
  values ('save_the_date', 'complete', 'madreperla-std', '{}'::jsonb, '{it}', '2027-09-18')$$),
  '23514', null, 'il Save the Date non ha Essential né Complete');

reset role;
insert into public.invitations (id, owner_id, product, tier, template_id, content, languages, event_date, event_end_date, slug)
values (:std, :anna, 'save_the_date', null, 'madreperla-std', '{}'::jsonb, '{it}', '2027-09-18', '2027-09-18', 'anna-luca-std');
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);

select is((select public.publish_invitation(:std, 'UNF-TEST-0003') ->> 'reason'), 'product', 'un codice per inviti non pubblica un Save the Date');
select is((select public.publish_invitation(:std, 'UNF-W4QE-81NZ') ->> 'ok'), 'true', 'il codice Save the Date lo pubblica');
select is((select expires_at from public.invitations where id = :std), '2027-09-19 00:00:00+02'::timestamptz,
  'completo fino al giorno delle nozze, poi diventa ricordo');
select is((select public.republish_invitation(:std) ->> 'expiresAt')::timestamptz, '2027-09-19 00:00:00+02'::timestamptz,
  'la ripubblicazione mantiene la stessa scadenza');
reset role;
select is((select private.invitation_expiry('invitation', '2027-09-18')), '2028-09-19 00:00:00+02'::timestamptz,
  'l''invito resta completo 12 mesi dopo la festa');
set local role authenticated;

-- ===== Prezzo con Complete =====
select is_empty($$update public.product_prices set complete_price_cents = 100 where id = 'save_the_date' returning id$$,
  'un cliente non cambia il prezzo con Complete');
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:admin::text)), true);
select lives_ok($$update public.product_prices set complete_price_cents = 2500 where id = 'save_the_date'$$,
  'admin con 2FA: imposta il prezzo con Complete');
select throws_ok($$update public.product_prices set complete_price_cents = 3900 where id = 'save_the_date'$$, '23514', null,
  'il prezzo con Complete costa meno del listino');
select throws_ok($$update public.product_prices set complete_price_cents = 9900 where id = 'invitation:complete'$$, '23514', null,
  'il prezzo con Complete vale solo per il Save the Date');

reset role;
select is((select details -> 'after' ->> 'complete' from public.audit_log where action = 'price.updated' order by id desc limit 1), '2500',
  'il cambio finisce nel registro');

select * from finish();
rollback;
