import "server-only";
import { includedDraft, includedTemplate, INCLUDED_PRODUCTS, templates, type InvitationContent } from "@unfold/templates";
import { validatorFor } from "@/lib/editor/server";
import { createClient } from "@/lib/supabase/server";

export type IncludedProduct = (typeof INCLUDED_PRODUCTS)[number];

/**
 * Save the Date e 3D Pop-Up inclusi nel Complete: dopo lo sblocco si creano le bozze che
 * mancano, compilate con i dati dell'invito. Si può richiamare quante volte si vuole
 * (il database ne tiene una per prodotto); una collezione che non li ha ancora li avrà
 * alla prossima chiamata, quando arrivano i template.
 */
export async function createIncluded(parentId: string): Promise<void> {
  const supabase = await createClient();
  const { data: parent } = await supabase
    .from("invitations")
    .select("id, template_id, tier, unlocked_at, product, content")
    .eq("id", parentId)
    .maybeSingle();
  if (!parent || parent.product !== "invitation" || parent.tier !== "complete" || !parent.unlocked_at) return;
  const parentTemplate = templates[parent.template_id as keyof typeof templates];
  if (!parentTemplate) return;
  const { data: existing } = await supabase.from("invitations").select("product").eq("parent_invitation_id", parentId);
  const have = new Set((existing ?? []).map((r) => r.product));

  for (const product of INCLUDED_PRODUCTS) {
    if (have.has(product)) continue;
    const template = includedTemplate(templates, parentTemplate, product);
    if (!template) continue;
    const content = includedDraft(template, parent.content as unknown as InvitationContent);
    if (validatorFor(template)(content).errors.length) {
      console.error("[inclusi] bozza non valida", template.id);
      continue;
    }
    const { error } = await supabase.rpc("create_included_product", { p_parent: parentId, p_template: template.id, p_content: content as never });
    if (error) console.error("[inclusi] creazione non riuscita", template.id, error.code);
  }
}
