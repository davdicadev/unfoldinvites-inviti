-- Secondo invito: Santorini (design di Claude Design, "La porta si apre sul mare").
-- Il template esiste nel codice; qui entra nel catalogo. L'admin può nasconderlo da /admin.
insert into public.templates (id, product, name, schema_version, is_visible, sort_order) values
  ('santorini', 'invitation', 'Santorini', 1, true, 2)
on conflict (id) do nothing;
