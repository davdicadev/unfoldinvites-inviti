-- Fase 7 · Privacy: conservazione dei dati (decisioni del 2 dicembre).
--
-- Bozze mai pubblicate: avviso via email dopo 11 mesi senza modifiche, cancellazione
-- 30 giorni dopo l'avviso (12 mesi in tutto). Si cancella solo se l'avviso è partito.
-- Aprire o modificare la bozza azzera il conto.
-- Candidature: rifiutate o mai valutate cancellate dopo 6 mesi; approvate dopo 24 mesi
-- (o prima, con l'account della coppia).
-- Il lavoro lo fa la pulizia notturna del sito, con la chiave di servizio.

create table public.draft_deletion_notices (
  invitation_id uuid primary key references public.invitations (id) on delete cascade,
  warned_at timestamptz not null default now(),
  delete_after timestamptz not null
);
-- Solo il server (chiave di servizio) legge e scrive gli avvisi.
alter table public.draft_deletion_notices enable row level security;
revoke all on public.draft_deletion_notices from anon, authenticated;

/** La coppia apre la bozza avvisata: si tiene, e il conto dei 12 mesi riparte. */
create function public.keep_draft(p_invitation uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.invitations i
     where i.id = p_invitation and i.owner_id = (select auth.uid()) and i.status = 'draft'
  ) then
    return false;
  end if;
  delete from public.draft_deletion_notices where invitation_id = p_invitation;
  if not found then return false; end if;
  update public.invitations set updated_at = now() where id = p_invitation;
  return true;
end;
$$;
revoke all on function public.keep_draft(uuid) from public, anon;
grant execute on function public.keep_draft(uuid) to authenticated;

/** Bozze da avvisare: mai pubblicate, senza modifiche da 11 mesi, non ancora avvisate. */
create function private.drafts_to_warn(p_now timestamptz default now())
returns table (invitation_id uuid, email text, couple text, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.id, p.email,
         coalesce(i.content #>> '{couple,partner1}', '') || ' e ' || coalesce(i.content #>> '{couple,partner2}', ''),
         i.updated_at
    from public.invitations i
    join public.profiles p on p.id = i.owner_id
   where i.status = 'draft'
     and i.updated_at <= p_now - interval '11 months'
     and not exists (select 1 from public.draft_deletion_notices n where n.invitation_id = i.id)
   order by i.updated_at
   limit 500;
$$;

/** Bozze da cancellare: avvisate, scadute, e non modificate dopo l'avviso. */
create function private.drafts_to_delete(p_now timestamptz default now())
returns table (invitation_id uuid, owner_id uuid)
language sql stable security definer set search_path = '' as $$
  select i.id, i.owner_id
    from public.draft_deletion_notices n
    join public.invitations i on i.id = n.invitation_id
   where i.status = 'draft' and n.delete_after <= p_now and i.updated_at <= n.warned_at
   limit 500;
$$;

/** Candidature oltre il tempo di conservazione: le cancella e dice quante. */
create function private.purge_applications(p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  delete from public.applications
   where (status in ('new', 'rejected') and created_at <= p_now - interval '6 months')
      or (status = 'approved' and created_at <= p_now - interval '24 months');
  get diagnostics n = row_count;
  if n > 0 then
    perform private.audit('applications.purged', 'applications', null, jsonb_build_object('count', n));
  end if;
  return n;
end;
$$;

revoke all on function private.drafts_to_warn(timestamptz), private.drafts_to_delete(timestamptz), private.purge_applications(timestamptz)
  from public, anon, authenticated;
grant execute on function private.drafts_to_warn(timestamptz), private.drafts_to_delete(timestamptz), private.purge_applications(timestamptz)
  to service_role;

-- Il server le chiama via PostgREST: wrapper in public, solo per la chiave di servizio.
create function public.privacy_drafts_to_warn() returns table (invitation_id uuid, email text, couple text, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$ select * from private.drafts_to_warn(now()); $$;
create function public.privacy_drafts_to_delete() returns table (invitation_id uuid, owner_id uuid)
language sql stable security definer set search_path = '' as $$ select * from private.drafts_to_delete(now()); $$;
create function public.privacy_purge_applications() returns integer
language sql security definer set search_path = '' as $$ select private.purge_applications(now()); $$;
revoke all on function public.privacy_drafts_to_warn(), public.privacy_drafts_to_delete(), public.privacy_purge_applications() from public, anon, authenticated;
grant execute on function public.privacy_drafts_to_warn(), public.privacy_drafts_to_delete(), public.privacy_purge_applications() to service_role;

/** Bozze in attesa di cancellazione (per la panoramica del backoffice). */
create function public.admin_pending_draft_deletions() returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then
    raise exception 'solo lo staff verificato' using errcode = '42501';
  end if;
  return (select count(*) from public.draft_deletion_notices);
end;
$$;
revoke all on function public.admin_pending_draft_deletions() from public, anon;
grant execute on function public.admin_pending_draft_deletions() to authenticated;

-- ---------------------------------------------------------------------------
-- Registro e account eliminati
-- ---------------------------------------------------------------------------
-- Il registro resta in sola aggiunta, con un'eccezione: quando un account viene eliminato
-- la voce resta, ma perde il riferimento alla persona (actor_id → null, dalla chiave esterna).
create or replace function private.audit_log_is_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.actor_id is not null and new.actor_id is null
     and new.id = old.id and new.action = old.action and new.target_table is not distinct from old.target_table
     and new.target_id is not distinct from old.target_id and new.details = old.details and new.created_at = old.created_at then
    return new;
  end if;
  raise exception 'audit_log è in sola aggiunta' using errcode = '42501';
end;
$$;

-- Un codice usato resta usato anche se la coppia elimina l'account: used_by diventa null
-- (chiave esterna), used_at resta. Prima il vincolo chiedeva entrambi e bloccava l'eliminazione.
alter table public.gift_codes drop constraint gift_codes_used_together;
alter table public.gift_codes add constraint gift_codes_used_together check (used_by is null or used_at is not null);
