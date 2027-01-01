-- Nessuna password sugli account e RLS su ogni tabella.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (id, email, encrypted_password) values ('99999999-9999-4999-8999-999999999999', 'senza.password@unfold.test', 'impronta');
select is((select encrypted_password from auth.users where id = '99999999-9999-4999-8999-999999999999'), null, 'alla creazione la password non si salva');
update auth.users set encrypted_password = 'impronta' where id = '99999999-9999-4999-8999-999999999999';
select is((select encrypted_password from auth.users where id = '99999999-9999-4999-8999-999999999999'), null, 'nemmeno dopo');
select is((select count(*) from auth.users where encrypted_password is not null), 0::bigint, 'nessun account ha una password');
select is(
  (select coalesce(string_agg(relnamespace::regnamespace || '.' || relname, ', '), '') from pg_class
    where relkind in ('r', 'p') and relnamespace in ('public'::regnamespace, 'private'::regnamespace) and not relrowsecurity),
  '', 'RLS su ogni tabella, anche interna');

select * from finish();
rollback;
