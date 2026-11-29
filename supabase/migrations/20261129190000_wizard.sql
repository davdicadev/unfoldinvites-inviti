-- Fase 2 · Wizard: disponibilità del link.

-- Il cliente non vede gli inviti degli altri (RLS), quindi non può sapere da solo se
-- un link è già preso. Questa funzione risponde solo sì/no, senza rivelare di chi è.
create function public.slug_available(p_slug text, p_invitation uuid default null)
returns boolean
language sql stable security definer set search_path = '' as $$
  select p_slug ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$'
     and p_slug !~ '--'
     and not exists (select 1 from public.reserved_slugs r where r.slug = p_slug)
     and not exists (
       select 1 from public.invitations i
       where i.slug = p_slug and (p_invitation is null or i.id <> p_invitation)
     );
$$;
revoke all on function public.slug_available(text, uuid) from public, anon;
grant execute on function public.slug_available(text, uuid) to authenticated;
