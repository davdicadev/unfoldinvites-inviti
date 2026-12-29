-- Catalogo: template e brani di prova. Niente dati personali: si carica in locale
-- (prima di seed.sql) e in staging (workflow "Staging"). Si può rilanciare.

insert into public.templates (id, collection, product, name, is_published, sort_order) values
  ('madreperla', 'madreperla', 'invitation', 'Madreperla', true, 1),
  ('santorini', 'santorini', 'invitation', 'Santorini', true, 2),
  ('zagara', 'zagara', 'invitation', 'Zagara', true, 3),
  ('madreperla-std', 'madreperla', 'save_the_date', 'Madreperla · Save the Date', false, 4),
  ('madreperla-popup', 'madreperla', 'save_the_date_popup', 'Madreperla · Save the Date 3D Pop-Up', false, 5),
  ('santorini-std', 'santorini', 'save_the_date', 'Santorini · Save the Date', false, 8),
  ('santorini-popup', 'santorini', 'save_the_date_popup', 'Santorini · Save the Date 3D Pop-Up', false, 9),
  ('zagara-std', 'zagara', 'save_the_date', 'Zagara · Save the Date', false, 6),
  ('zagara-popup', 'zagara', 'save_the_date_popup', 'Zagara · Save the Date 3D Pop-Up', false, 7)
on conflict (id) do update set collection = excluded.collection, product = excluded.product, name = excluded.name; -- pubblicazione e ordine li decide l'admin

-- Musica DI PROVA (file in supabase/storage/music, generati da scripts/make-test-music.py).
-- I brani veri, con diritti verificati, li caricherà l'admin dal backoffice.
insert into public.music_tracks (title, mood, file_path, duration_seconds, is_basic, rights_verified, is_published, sort_order)
select * from (values
  ('Valzer sul lago', 'romantico', 'valzer-sul-lago.mp3', 24, true, true, true, 1),
  ('Mattino a Bellagio', 'luminoso', 'mattino-a-bellagio.mp3', 24, true, true, true, 2),
  ('Promessa', 'emozionante', 'promessa.mp3', 24, false, true, true, 3),
  ('Luce di giugno', 'allegro', 'luce-di-giugno.mp3', 24, false, true, true, 4),
  ('Giardino di aranci', 'mediterraneo', 'giardino-di-aranci.mp3', 24, false, true, true, 5),
  ('Ultimo ballo', 'elegante', 'ultimo-ballo.mp3', 24, false, true, true, 6),
  ('Brano nascosto', 'prova', 'promessa.mp3', 24, false, false, false, 7)
) as t(title, mood, file_path, duration_seconds, is_basic, rights_verified, is_published, sort_order)
where not exists (select 1 from public.music_tracks);
