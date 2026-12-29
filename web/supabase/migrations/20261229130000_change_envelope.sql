-- "Cambia busta": sempre in bozza, gratis per 7 giorni dalla prima pubblicazione quando è online.
-- Il template si cambia solo da qui: togliendo il permesso sulla colonna, il limite non si aggira.
revoke update (template_id) on public.invitations from authenticated;

create function public.change_envelope(p_invitation uuid, p_template text, p_content jsonb)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_inv public.invitations;
begin
  select * into v_inv from public.invitations where id = p_invitation for update;
  if v_inv.id is null or v_inv.product <> 'invitation' or not private.can_edit_invitation(p_invitation) then
    raise exception 'envelope_not_allowed' using errcode = '42501';
  end if;
  if v_inv.published_at is not null and v_inv.published_at < now() - interval '7 days' then
    raise exception 'envelope_window_closed' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.templates where id = p_template and product = 'invitation' and is_published) then
    raise exception 'envelope_unknown' using errcode = 'P0001';
  end if;
  if p_content ->> 'template' is distinct from p_template then
    raise exception 'envelope_mismatch' using errcode = '22023';
  end if;
  update public.invitations set template_id = p_template, content = p_content where id = p_invitation;
  -- Save the Date e Pop-Up non ancora online seguono la nuova collezione: l'app li ricrea.
  delete from public.invitations where parent_invitation_id = p_invitation and published_slug is null;
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
    values (auth.uid(), 'invitation.envelope', 'invitations', p_invitation::text, jsonb_build_object('from', v_inv.template_id, 'to', p_template));
end;
$$;
revoke all on function public.change_envelope(uuid, text, jsonb) from public, anon;
grant execute on function public.change_envelope(uuid, text, jsonb) to authenticated;

-- Avvisi via email per le nuove risposte (li manda il Worker degli inviti): accesi, si possono spegnere.
alter table public.invitations add column notify_replies boolean not null default true;
grant update (notify_replies) on public.invitations to authenticated;
