-- Email mandate dalla piattaforma (oltre a quelle dell'accesso, che manda Supabase Auth).
-- Serve a limitare gli invii: per ora "Invia a me" dall'anteprima (D4-Anteprima),
-- al massimo 5 l'ora per persona e solo all'indirizzo con cui si è entrati.
-- Nessuno la legge dall'app: niente policy (la vedono solo il server e, più avanti, l'audit).

create table public.email_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('preview')),
  invitation_id uuid references public.invitations (id) on delete set null,
  created_at timestamptz not null default now()
);

create index email_log_user_kind_time on public.email_log (user_id, kind, created_at desc);

alter table public.email_log enable row level security;
revoke all on public.email_log from anon, authenticated;

-- Registra l'invio dell'anteprima, se consentito. Fallisce se chi chiama non può vedere
-- l'invito o se ha già mandato 5 anteprime nell'ultima ora.
create function public.claim_preview_email(p_invitation uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not private.can_read_invitation(p_invitation) then
    raise exception 'email_not_allowed' using errcode = '42501';
  end if;
  -- Un invio alla volta per persona: niente corse tra richieste parallele.
  perform pg_advisory_xact_lock(hashtextextended('email_preview:' || auth.uid()::text, 0));
  if (select count(*) from public.email_log
      where user_id = auth.uid() and kind = 'preview' and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'email_limit' using errcode = 'P0001';
  end if;
  insert into public.email_log (user_id, kind, invitation_id) values (auth.uid(), 'preview', p_invitation);
  return true;
end;
$$;

revoke all on function public.claim_preview_email(uuid) from public, anon;
grant execute on function public.claim_preview_email(uuid) to authenticated;
