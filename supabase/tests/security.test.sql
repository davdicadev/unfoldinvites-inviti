-- Controlli di sicurezza su tutto lo schema: valgono anche per le tabelle che verranno.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

select is(
  (select array_agg(c.relname::text order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity),
  null, 'RLS attiva su ogni tabella di public');

select is(
  (select array_agg(table_name::text order by table_name) from information_schema.role_table_grants
    where table_schema = 'public' and grantee = 'anon' and privilege_type in ('INSERT', 'UPDATE', 'DELETE')),
  null, 'chi non è collegato non scrive direttamente in nessuna tabella');

select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prosecdef
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%')),
  null, 'ogni funzione security definer fissa il search_path');

select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private' and has_function_privilege('anon', p.oid, 'execute')
      and p.proname not in ('current_user_role', 'has_aal2', 'is_staff', 'is_admin')),
  null, 'le funzioni private non sono eseguibili da chi non è collegato');

-- (In CI il database parte senza lo storage: i bucket possono non esserci.)
select is(
  (select array_agg(id order by id) from storage.buckets where public and id <> 'music'),
  null, 'solo la libreria musicale è pubblica');

select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'privacy\_%' and has_function_privilege('authenticated', p.oid, 'execute')),
  null, 'la pulizia dei dati la chiama solo il server');

select * from finish();
rollback;
