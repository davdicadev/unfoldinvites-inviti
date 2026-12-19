-- Traduzione automatica (passo Lingue): solo dopo l'acquisto dell'invito, fino a 10 volte.
-- Decisione del 19/12/2026: prima dell'acquisto gli sposi traducono a mano.

-- Quando l'invito è stato acquistato (codice regalo o, più avanti, pagamento).
-- Lo scrive solo il server con i suoi permessi: gli utenti non possono modificarlo.
alter table public.invitations add column unlocked_at timestamptz;

-- Contatore e testi già tradotti, in una tabella a parte per non toccare updated_at
-- dell'invito (che l'editor usa per non sovrascrivere modifiche concorrenti).
create table public.invitation_translations (
  invitation_id uuid primary key references public.invitations (id) on delete cascade,
  used integer not null default 0 check (used between 0 and 10),
  -- percorso del testo → testo italiano tradotto l'ultima volta (per ritradurre solo i cambiati)
  sources jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.invitation_translations enable row level security;
revoke all on public.invitation_translations from anon, authenticated;
grant select on public.invitation_translations to authenticated;

create policy invitation_translations_select on public.invitation_translations
for select to authenticated
using ((select private.can_read_invitation(invitation_id)));

-- Consuma una traduzione automatica e ricorda i testi tradotti. Atomica: fallisce se
-- l'invito non è acquistato, se le 10 traduzioni sono finite o se l'utente non può modificarlo.
-- Restituisce quante ne restano.
create function public.claim_auto_translation(p_invitation uuid, p_sources jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_used integer;
begin
  if not private.can_edit_invitation(p_invitation) then
    raise exception 'translation_not_allowed' using errcode = '42501';
  end if;
  if not exists (select 1 from public.invitations where id = p_invitation and unlocked_at is not null) then
    raise exception 'translation_locked' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_sources) <> 'object' or pg_column_size(p_sources) > 300000 then
    raise exception 'translation_bad_sources' using errcode = '22023';
  end if;

  insert into public.invitation_translations as t (invitation_id, used, sources)
  values (p_invitation, 1, p_sources)
  on conflict (invitation_id) do update
    set used = t.used + 1, sources = t.sources || excluded.sources, updated_at = now()
    where t.used < 10
  returning used into v_used;

  if v_used is null then
    raise exception 'translation_limit' using errcode = 'P0001';
  end if;
  return 10 - v_used;
end;
$$;

revoke all on function public.claim_auto_translation(uuid, jsonb) from public, anon;
grant execute on function public.claim_auto_translation(uuid, jsonb) to authenticated;
