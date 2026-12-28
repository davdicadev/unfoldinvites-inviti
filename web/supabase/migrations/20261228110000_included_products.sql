-- Save the Date e Save the Date 3D Pop-Up inclusi nell'invito Complete (decisione del 28/12/2026).
-- Il codice regalo si può usare prima di pubblicare: con un Complete sbloccato si creano
-- subito le bozze dei due prodotti inclusi, collegate all'invito e già sbloccate.

alter table public.invitations
  add column parent_invitation_id uuid references public.invitations (id) on delete cascade,
  add constraint invitations_parent_product check (parent_invitation_id is null or product <> 'invitation');

-- Un solo Save the Date e un solo Pop-Up per invito.
create unique index invitations_included_unique on public.invitations (parent_invitation_id, product)
  where parent_invitation_id is not null;

-- Una volta sbloccata, la versione non si cambia più a mano (prima valeva solo dopo la
-- pubblicazione): con il codice usato in bozza, un Essential non diventa Complete gratis.
create or replace function private.guard_invitation_tier() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.tier is distinct from old.tier and (old.status <> 'draft' or old.unlocked_at is not null)
     and current_user = 'authenticated' and not private.is_admin() then
    raise exception 'La versione si cambia solo finché l''invito è in bozza e non è sbloccato'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Crea (una volta sola) la bozza di un prodotto incluso. I contenuti li prepara l'app dai
-- dati dell'invito; qui si controlla il diritto: invito degli sposi, Complete, sbloccato,
-- template del prodotto giusto e della stessa collezione. Restituisce l'id della bozza.
create function public.create_included_product(p_parent uuid, p_template text, p_content jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parent public.invitations;
  v_collection text;
  v_template public.templates;
  v_id uuid;
begin
  select * into v_parent from public.invitations where id = p_parent for update;
  if v_parent.id is null or auth.uid() is null or v_parent.owner_id is distinct from auth.uid()
     or v_parent.studio_id is not null or v_parent.product <> 'invitation' or v_parent.status = 'archived' then
    raise exception 'included_not_allowed' using errcode = '42501';
  end if;
  if v_parent.tier <> 'complete' or v_parent.unlocked_at is null then
    raise exception 'included_not_entitled' using errcode = 'P0001';
  end if;
  select collection into v_collection from public.templates where id = v_parent.template_id;
  select * into v_template from public.templates where id = p_template;
  if v_template.id is null or v_template.collection is distinct from v_collection
     or v_template.product not in ('save_the_date', 'save_the_date_popup') then
    raise exception 'included_template' using errcode = '22023';
  end if;
  if jsonb_typeof(p_content) <> 'object' then
    raise exception 'included_content' using errcode = '22023';
  end if;

  select id into v_id from public.invitations where parent_invitation_id = p_parent and product = v_template.product;
  if v_id is not null then
    return v_id;
  end if;

  insert into public.invitations (owner_id, product, tier, template_id, content, days, languages, event_date, unlocked_at, parent_invitation_id)
  values (
    v_parent.owner_id, v_template.product, 'complete', v_template.id, p_content,
    coalesce(p_content -> 'days', '[]'::jsonb), v_parent.languages, v_parent.event_date, now(), p_parent
  )
  returning id into v_id;
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
    values (auth.uid(), 'included.create', 'invitations', v_id::text, jsonb_build_object('parent', p_parent, 'product', v_template.product));
  return v_id;
end;
$$;

revoke all on function public.create_included_product(uuid, text, jsonb) from public, anon;
grant execute on function public.create_included_product(uuid, text, jsonb) to authenticated;
