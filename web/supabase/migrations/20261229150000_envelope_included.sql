-- Save the Date e Pop-Up ora si modificano: con "Cambia busta" quelli non ancora online passano
-- alla nuova collezione con i loro contenuti, invece di essere cancellati e ricreati.
drop function public.change_envelope(uuid, text, jsonb);

create function public.change_envelope(p_invitation uuid, p_template text, p_content jsonb, p_included jsonb default '[]')
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_inv public.invitations;
  v_collection text;
begin
  select * into v_inv from public.invitations where id = p_invitation for update;
  if v_inv.id is null or v_inv.product <> 'invitation' or not private.can_edit_invitation(p_invitation) then
    raise exception 'envelope_not_allowed' using errcode = '42501';
  end if;
  if v_inv.published_at is not null and v_inv.published_at < now() - interval '7 days' then
    raise exception 'envelope_window_closed' using errcode = 'P0001';
  end if;
  select collection into v_collection from public.templates where id = p_template and product = 'invitation' and is_published;
  if v_collection is null then
    raise exception 'envelope_unknown' using errcode = 'P0001';
  end if;
  if p_content ->> 'template' is distinct from p_template then
    raise exception 'envelope_mismatch' using errcode = '22023';
  end if;
  update public.invitations set template_id = p_template, content = p_content where id = p_invitation;

  -- Solo i figli di questo invito, dello stesso prodotto e della collezione scelta.
  update public.invitations c
    set template_id = t.id, content = x.content
    from jsonb_to_recordset(p_included) as x (id uuid, template text, content jsonb)
    join public.templates t on t.id = x.template and t.collection = v_collection
    where c.id = x.id and c.parent_invitation_id = p_invitation and c.published_slug is null
      and c.product = t.product and x.content ->> 'template' = t.id;
  delete from public.invitations c
    using public.templates t
    where c.parent_invitation_id = p_invitation and c.published_slug is null and t.id = c.template_id and t.collection <> v_collection;

  insert into public.audit_log (actor_id, action, target_table, target_id, details)
    values (auth.uid(), 'invitation.envelope', 'invitations', p_invitation::text, jsonb_build_object('from', v_inv.template_id, 'to', p_template));
end;
$$;
revoke all on function public.change_envelope(uuid, text, jsonb, jsonb) from public, anon;
grant execute on function public.change_envelope(uuid, text, jsonb, jsonb) to authenticated;
