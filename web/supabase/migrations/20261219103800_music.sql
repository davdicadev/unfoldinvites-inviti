-- Libreria musicale di Unfold: brani con diritti commerciali, caricati solo dall'admin.
-- Archivio pubblico in lettura (i brani finiscono comunque negli inviti pubblicati),
-- nessun dato personale. Gli utenti non caricano audio.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('music', 'music', true, 15728640, array['audio/mpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy music_admin_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'music' and (select private.is_admin()));

create policy music_admin_update on storage.objects
for update to authenticated
using (bucket_id = 'music' and (select private.is_admin()))
with check (bucket_id = 'music' and (select private.is_admin()));

create policy music_admin_delete on storage.objects
for delete to authenticated
using (bucket_id = 'music' and (select private.is_admin()));

-- file_path è il nome del file nell'archivio "music" (es. valzer-sul-lago.mp3).
alter table public.music_tracks
  add constraint music_tracks_file_path_format check (file_path ~ '^[a-z0-9][a-z0-9-]{0,80}\.mp3$');
