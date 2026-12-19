-- Passo Link: indirizzo dell'invito, unfoldinvites.com/<slug>.
-- Lo slug è unico (vincolo già in invitations) e non può essere una parola riservata:
-- percorsi della piattaforma e della landing, marchio, collezioni, parole che
-- confonderebbero gli ospiti. L'elenco sta nel database, così vale per tutti i percorsi
-- di scrittura (editor, planner, admin) e l'admin può allungarlo senza un rilascio.

create table public.reserved_slugs (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]*$'),
  created_at timestamptz not null default now()
);

alter table public.reserved_slugs enable row level security;
-- Nessuna policy: lo leggono solo le funzioni qui sotto (e il ruolo di servizio).
revoke all on public.reserved_slugs from anon, authenticated;

insert into public.reserved_slugs (slug) values
  -- piattaforma e infrastruttura
  ('app'), ('pro'), ('admin'), ('api'), ('frame'), ('assets'), ('static'), ('media'), ('cdn'),
  ('auth'), ('login'), ('logout'), ('accesso'), ('signup'), ('account'), ('dashboard'),
  ('settings'), ('impostazioni'), ('webhook'), ('webhooks'), ('rsvp'), ('zip'), ('download'),
  ('www'), ('mail'), ('email'), ('smtp'), ('status'), ('staging'), ('test'), ('demo'),
  ('preview'), ('anteprima'), ('null'), ('undefined'), ('index'), ('home'),
  -- landing (pagine e file pubblici)
  ('privacy'), ('cookie'), ('cookies'), ('termini'), ('terms'), ('grazie'), ('thanks'),
  ('robots'), ('sitemap'), ('favicon'), ('og-it'), ('og-en'), ('logo-512'), ('404'), ('500'),
  -- lingue predisposte
  ('ita'), ('eng'),
  -- marchio, prodotti e collezioni
  ('unfold'), ('unfoldinvites'), ('unfold-pro'), ('alchemist'), ('alchemist-lab'),
  ('inviti'), ('invito'), ('invitation'), ('invitations'), ('invite'), ('invites'),
  ('save-the-date'), ('savethedate'), ('pop-up'), ('popup'), ('madreperla'), ('santorini'), ('zagara'),
  ('essential'), ('complete'), ('collezioni'), ('collections'),
  -- pagine che potremmo aggiungere
  ('aiuto'), ('help'), ('supporto'), ('support'), ('contatti'), ('contact'), ('chi-siamo'),
  ('about'), ('blog'), ('prezzi'), ('pricing'), ('planner'), ('planners'), ('partner'),
  ('partners'), ('regalo'), ('regali'), ('gift'), ('referral'), ('codice'), ('codici'),
  ('lista-attesa'), ('waitlist'), ('legal'), ('note-legali'), ('faq'), ('docs'), ('pareri'),
  ('reviews'), ('matrimonio'), ('matrimoni'), ('wedding'), ('weddings');

create function private.slug_status(p_slug text, p_invitation uuid) returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_slug is null or p_slug !~ '^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$' or p_slug like '%--%' then 'invalid'
    when exists (select 1 from public.reserved_slugs r where r.slug = p_slug) then 'reserved'
    when exists (select 1 from public.invitations i where i.slug = p_slug and i.id = p_invitation) then 'current'
    when exists (select 1 from public.invitations i where i.slug = p_slug) then 'taken'
    else 'available'
  end;
$$;

-- Le parole riservate restano tali per ogni scrittura, non solo dall'editor.
create function private.reject_reserved_slug() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.slug is not null and exists (select 1 from public.reserved_slugs r where r.slug = new.slug) then
    raise exception 'slug_reserved' using errcode = '23514';
  end if;
  if new.slug like '%--%' then
    raise exception 'slug_invalid' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger invitations_reserved_slug
  before insert or update of slug on public.invitations
  for each row execute function private.reject_reserved_slug();

-- Disponibilità di alcuni indirizzi, per il passo Link. Solo per chi modifica l'invito,
-- al massimo 8 indirizzi per chiamata (gli altri inviti restano invisibili: si dice solo
-- se l'indirizzo è libero, mai di chi è).
create function public.check_slugs(p_invitation uuid, p_slugs text[])
returns table (slug text, status text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.can_edit_invitation(p_invitation) then
    raise exception 'slug_not_allowed' using errcode = '42501';
  end if;
  if coalesce(cardinality(p_slugs), 0) > 8 then
    raise exception 'too_many_slugs' using errcode = '22023';
  end if;
  return query
    select s.v, private.slug_status(s.v, p_invitation)
    from unnest(p_slugs) with ordinality as s(v, n)
    order by s.n;
end;
$$;

revoke all on function public.check_slugs(uuid, text[]) from public, anon;
grant execute on function public.check_slugs(uuid, text[]) to authenticated;
revoke all on function private.slug_status(text, uuid) from public, anon, authenticated;
