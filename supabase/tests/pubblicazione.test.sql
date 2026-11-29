-- Test della pubblicazione: codici regalo, tentativi, link, ripubblicazione.
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

\set admin    '\'11111111-1111-4111-8111-111111111111\''
\set giulia   '\'33333333-3333-4333-8333-333333333333\''
\set anna     '\'44444444-4444-4444-8444-444444444444\''
\set inv_g    '\'aaaaaaaa-0000-4000-8000-000000000001\''
\set inv_a    '\'aaaaaaaa-0000-4000-8000-000000000002\''

-- ===== Anna: bozza Essential, codice libero =====
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);

select is((select public.publish_invitation(:inv_a, 'UNF-3HD8-PL2C') ->> 'reason'), 'incomplete', 'senza link non si pubblica');
update public.invitations set slug = 'anna-e-luca' where id = :inv_a;

select is((select public.publish_invitation(:inv_a, 'UNF-XXXX-XXXX') ->> 'reason'), 'invalid', 'codice inesistente');
select is((select public.publish_invitation(:inv_a, 'UNF-7K2M-Q9XA') ->> 'reason'), 'used', 'codice già usato');
select is((select public.publish_invitation(:inv_a, 'UNF-W4QE-81NZ') ->> 'reason'), 'product', 'codice di un altro prodotto (Save the Date)');
select is((select public.publish_invitation(:inv_g, 'UNF-3HD8-PL2C') ->> 'reason'), 'notFound', 'non si pubblica l''invito di un altro');

select is((select public.check_gift_code(:inv_a, 'UNF-9TRB-6MKD')), 'ok', 'controllo preliminare: codice valido');
select is((select used_at from public.gift_codes where code = 'UNF-9TRB-6MKD'), null, 'il controllo non consuma il codice');

-- Un codice "Complete" pubblica anche un invito Essential, scritto anche minuscolo e con spazi.
select is((select public.publish_invitation(:inv_a, ' unf-3hd8-pl2c ') ->> 'ok'), 'true', 'il codice pubblica la bozza Essential');
select is((select status::text from public.invitations where id = :inv_a), 'published', 'l''invito è pubblicato');
select is((select tier::text from public.invitations where id = :inv_a), 'essential', 'la versione resta quella della bozza');
select is((select published_slug from public.invitations where id = :inv_a), 'anna-e-luca', 'link pubblicato registrato');
select is((select expires_at from public.invitations where id = :inv_a), '2028-07-04 00:00:00+02'::timestamptz,
  'online fino a 12 mesi dopo l''ultimo giorno (3 luglio 2027)');
select is((select public.publish_invitation(:inv_a, 'UNF-9TRB-6MKD') ->> 'reason'), 'alreadyPublished', 'non si pubblica due volte');

-- ===== Il codice è monouso =====
reset role;
select is((select used_for::text from public.gift_codes where code = 'UNF-3HD8-PL2C'), :inv_a, 'il codice è legato all''invito');
select is((select count(*)::int from public.audit_log where action = 'invitation.published'), 1, 'pubblicazione nel registro');

-- ===== Cambio di link dopo la pubblicazione =====
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);

update public.invitations set slug = 'anna-luca-2027' where id = :inv_a;
select is((select public.republish_invitation(:inv_a) ->> 'slugChanges'), '1', 'primo cambio di link');
select is((select public.republish_invitation(:inv_a) -> 'oldSlugs'), '["anna-e-luca"]'::jsonb, 'il vecchio link resta per il rimando');
select is((select public.slug_available('anna-e-luca', null)), false, 'il vecchio link non è libero per gli altri');
select is((select public.slug_available('anna-e-luca', :inv_a)), true, 'ma la coppia può tornare al suo vecchio link');

-- Fino a 5 cambi.
update public.invitations set slug = 'anna-luca-a' where id = :inv_a;
select ok((select (public.republish_invitation(:inv_a) ->> 'ok')::boolean), 'secondo cambio');
update public.invitations set slug = 'anna-luca-b' where id = :inv_a;
select ok((select (public.republish_invitation(:inv_a) ->> 'ok')::boolean), 'terzo cambio');
update public.invitations set slug = 'anna-luca-c' where id = :inv_a;
select ok((select (public.republish_invitation(:inv_a) ->> 'ok')::boolean), 'quarto cambio');
update public.invitations set slug = 'anna-luca-d' where id = :inv_a;
select is((select public.republish_invitation(:inv_a) ->> 'slugChanges'), '5', 'quinto cambio');
select throws_ok(format($$update public.invitations set slug = 'anna-luca-e' where id = %L$$, :inv_a),
  '42501', 'Il link si può cambiare al massimo 5 volte', 'il sesto cambio è bloccato');

-- ===== Giulia non può prendere un link di Anna =====
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:giulia::text)), true);
select throws_ok(format($$update public.invitations set slug = 'anna-e-luca' where id = %L$$, :inv_g),
  '23505', 'Questo link non è disponibile', 'un link avuto da un altro invito è occupato');

-- ===== Troppi tentativi =====
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal1"}', to_json(:anna::text)), true);
insert into public.invitations (template_id, tier, slug, event_date) values ('madreperla', 'complete', 'anna-seconda', '2027-08-01');
select is((select count(*)::int from (select public.check_gift_code(id, 'UNF-NOPE-' || lpad(g::text, 4, '0')) from public.invitations, generate_series(1, 9) g
  where slug = 'anna-seconda') x), 9, 'altri tentativi sbagliati');
select is((select public.publish_invitation(id, 'UNF-9TRB-6MKD') ->> 'reason' from public.invitations where slug = 'anna-seconda'), 'tooMany',
  'dopo 10 errori in un''ora anche il codice giusto è bloccato');

-- ===== Codici creati dall'admin =====
select throws_ok($$select public.admin_create_gift_codes(5, 'invitation', 'x', null)$$, '42501', null, 'un cliente non crea codici');
select set_config('request.jwt.claims', format('{"sub":%s,"role":"authenticated","aal":"aal2"}', to_json(:admin::text)), true);
select is((select count(*)::int from public.admin_create_gift_codes(20, 'invitation', 'Prova', now() + interval '90 days') c
  where c ~ '^UNF-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$'), 20, 'l''admin crea 20 codici nel formato giusto');

select * from finish();
rollback;
