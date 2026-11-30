-- Test dei prezzi: pubblici in lettura, modificabili solo dall'admin verificato.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

\set admin  '\'11111111-1111-4111-8111-111111111111\''
\set collab '\'22222222-2222-4222-8222-222222222222\''
\set anna   '\'44444444-4444-4444-8444-444444444444\''

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select list_price_cents from public.product_prices where id = 'invitation:complete'), 11900, 'chiunque legge i prezzi');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);
select is_empty($$update public.product_prices set list_price_cents = 100 where id = 'invitation:complete' returning id$$, 'un cliente non cambia i prezzi');

select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:collab::text)), true);
select is_empty($$update public.product_prices set list_price_cents = 100 where id = 'invitation:complete' returning id$$, 'una collaboratrice non cambia i prezzi');

select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:admin::text)), true);
select is_empty($$update public.product_prices set list_price_cents = 100 where id = 'invitation:complete' returning id$$, 'admin senza 2FA: niente');

select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:admin::text)), true);
select lives_ok($$update public.product_prices set sale_price_cents = 8900, sale_label = 'Offerta di primavera' where id = 'invitation:complete'$$,
  'admin con 2FA: mette in sconto');
select throws_ok($$update public.product_prices set sale_price_cents = 12900 where id = 'invitation:complete'$$, '23514', null,
  'lo sconto deve costare meno del listino');
select throws_ok($$update public.product_prices set sale_starts_at = now() + interval '2 days', sale_ends_at = now() + interval '1 day' where id = 'invitation:complete'$$,
  '23514', null, 'la fine dello sconto viene dopo l''inizio');
select throws_ok($$update public.product_prices set product = 'proposal' where id = 'invitation:complete'$$, '42501', null,
  'prodotto e versione non si cambiano');

reset role;
select is((select details -> 'after' ->> 'sale' from public.audit_log where action = 'price.updated' order by id desc limit 1), '8900',
  'il cambio di prezzo finisce nel registro');

select * from finish();
rollback;
