-- Foto caricate dagli sposi (passo Foto dell'editor).
-- Archivio privato: le foto arrivano già ricodificate in WebP dal server (niente EXIF/GPS),
-- al massimo 300 KB l'una. Percorso: <utente che carica>/<invito>/<uuid>.webp

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invitation-photos', 'invitation-photos', false, 307200, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Invito a cui appartiene un oggetto (seconda cartella del percorso), se il percorso è valido.
create function private.photo_invitation(p_name text) returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
    then split_part(p_name, '/', 2)::uuid
  end;
$$;

-- Vede le foto chi può leggere l'invito. L'admin no: le foto sono contenuti privati degli sposi
-- (per l'anteprima dal backoffice si userà un percorso di servizio, con audit).
create policy invitation_photos_select on storage.objects
for select to authenticated
using (
  bucket_id = 'invitation-photos'
  and (select private.can_read_invitation(private.photo_invitation(name)))
);

-- Carica chi può modificare l'invito, solo nella propria cartella.
create policy invitation_photos_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'invitation-photos'
  and split_part(name, '/', 1) = (select auth.uid())::text
  and (select private.can_edit_invitation(private.photo_invitation(name)))
);

-- Toglie le foto chi può modificare l'invito (anche quelle caricate da altri collaboratori).
create policy invitation_photos_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'invitation-photos'
  and (select private.can_edit_invitation(private.photo_invitation(name)))
);
-- Nessuna policy di update: una foto non si sovrascrive, se ne carica una nuova.
