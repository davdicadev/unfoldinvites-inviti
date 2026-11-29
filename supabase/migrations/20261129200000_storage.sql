-- Fase 2 · Storage: foto degli inviti e libreria musicale.
--
-- Foto: bucket privato "invitation-photos". Ogni file sta in <utente>/<invito>/<file>.webp
-- e solo il proprietario lo legge, lo carica o lo cancella. Le foto arrivano già
-- ricodificate dal server (senza dati EXIF/GPS): il bucket accetta solo WebP.
-- Musica: bucket pubblico "music", in sola lettura per tutti; la scrive solo il server.

create policy "foto: il proprietario le legge"
  on storage.objects for select to authenticated
  using (bucket_id = 'invitation-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "foto: il proprietario le carica nei suoi inviti"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'invitation-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.invitations i
      where i.id::text = (storage.foldername(name))[2] and i.owner_id = (select auth.uid())
    )
  );

create policy "foto: il proprietario le cancella"
  on storage.objects for delete to authenticated
  using (bucket_id = 'invitation-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
