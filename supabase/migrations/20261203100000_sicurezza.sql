-- Fase 7 · Sicurezza: le funzioni dello schema private non sono eseguibili dagli utenti.
-- Le funzioni create dopo la fase 1 avevano il permesso predefinito di Postgres (PUBLIC).
-- Non erano raggiungibili dall'API (lo schema private non è esposto), ma le chiudiamo
-- comunque, anche per quelle future. Restano aperte solo le funzioni usate dalle regole RLS.

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.current_user_role(), private.has_aal2(), private.is_staff(), private.is_admin()
  to anon, authenticated, service_role;
alter default privileges in schema private revoke execute on functions from public;
-- Usata dal controllo sui link (trigger con i permessi dell'utente).
grant execute on function private.slug_taken_by_other(text, uuid) to authenticated;
-- Chiamate dalla pulizia notturna con la chiave di servizio.
grant execute on function private.drafts_to_warn(timestamptz), private.drafts_to_delete(timestamptz), private.purge_applications(timestamptz)
  to service_role;
