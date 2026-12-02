-- Fase 8 · Save the Date 3D Pop-Up.
--
-- 1. I template presenti nel codice esistono anche nel catalogo di produzione
--    (prima erano solo nei dati di prova). L'admin poi li mostra o li nasconde.
-- 2. Il Pop-Up segue le regole del Save the Date (decisione del 2 dicembre): scadenza al
--    giorno delle nozze (già così: invitation_expiry vale per tutto ciò che non è un invito)
--    e "prezzo con Complete" facoltativo anche per lui.

insert into public.templates (id, product, name, schema_version, is_visible, sort_order) values
  ('madreperla', 'invitation', 'Madreperla', 2, true, 1),
  ('madreperla-std', 'save_the_date', 'Madreperla · Save the Date', 1, true, 10),
  ('madreperla-popup', 'save_the_date_popup', 'Madreperla · 3D Pop-Up', 1, true, 20)
on conflict (id) do nothing;

alter table public.product_prices drop constraint product_prices_complete_only_std;
alter table public.product_prices add constraint product_prices_complete_only_std
  check (complete_price_cents is null or product in ('save_the_date', 'save_the_date_popup'));
