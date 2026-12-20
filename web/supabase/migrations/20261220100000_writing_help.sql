-- Aiuto AI per i testi delle sezioni (decisione del 20/12/2026).
-- Per invito: 10 richieste prima dell'acquisto, altre 30 dopo. Contatori in una tabella
-- a parte, per non toccare updated_at dell'invito (l'editor lo usa contro le sovrascritture).

create table public.invitation_writing_help (
  invitation_id uuid primary key references public.invitations (id) on delete cascade,
  used_draft integer not null default 0 check (used_draft between 0 and 10),
  used_unlocked integer not null default 0 check (used_unlocked between 0 and 30),
  updated_at timestamptz not null default now()
);

alter table public.invitation_writing_help enable row level security;
revoke all on public.invitation_writing_help from anon, authenticated;
grant select on public.invitation_writing_help to authenticated;

create policy invitation_writing_help_select on public.invitation_writing_help
for select to authenticated
using ((select private.can_read_invitation(invitation_id)));

-- Consuma una richiesta, dopo che il testo è arrivato. Atomica: fallisce se chi chiama non
-- può modificare l'invito o se le richieste della fase (bozza o acquistato) sono finite.
-- Restituisce quante ne restano nella fase attuale.
create function public.claim_writing_help(p_invitation uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_unlocked boolean;
  v_used integer;
begin
  if not private.can_edit_invitation(p_invitation) then
    raise exception 'writing_not_allowed' using errcode = '42501';
  end if;
  select unlocked_at is not null into v_unlocked from public.invitations where id = p_invitation;

  if v_unlocked then
    insert into public.invitation_writing_help as w (invitation_id, used_unlocked)
    values (p_invitation, 1)
    on conflict (invitation_id) do update
      set used_unlocked = w.used_unlocked + 1, updated_at = now()
      where w.used_unlocked < 30
    returning used_unlocked into v_used;
    if v_used is null then
      raise exception 'writing_limit' using errcode = 'P0001';
    end if;
    return 30 - v_used;
  end if;

  insert into public.invitation_writing_help as w (invitation_id, used_draft)
  values (p_invitation, 1)
  on conflict (invitation_id) do update
    set used_draft = w.used_draft + 1, updated_at = now()
    where w.used_draft < 10
  returning used_draft into v_used;
  if v_used is null then
    raise exception 'writing_limit' using errcode = 'P0001';
  end if;
  return 10 - v_used;
end;
$$;

revoke all on function public.claim_writing_help(uuid) from public, anon;
grant execute on function public.claim_writing_help(uuid) to authenticated;
