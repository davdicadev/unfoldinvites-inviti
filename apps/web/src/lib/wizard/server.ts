import "server-only";
import { createValidator, getTemplate, sectionCatalog, type InvitationContent, type TemplateDefinition } from "@unfold/templates";
import { createClient } from "@/lib/supabase/server";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const validators = new Map<string, ReturnType<typeof createValidator>>();
export function validatorFor(t: TemplateDefinition) {
  let v = validators.get(t.id);
  if (!v) {
    v = createValidator(t.schema);
    validators.set(t.id, v);
  }
  return v;
}

export type WizardInvitation = {
  id: string;
  status: "draft" | "published" | "archived";
  slug: string | null;
  updatedAt: string;
  content: InvitationContent;
  template: TemplateDefinition;
};

/**
 * Un invito della coppia collegata. Solo il proprietario: la RLS lascia leggere tutti gli
 * inviti anche allo staff, ma l'area clienti (risposte degli ospiti, export, pubblicazione,
 * versione offline) è solo della coppia. Lo staff vede gli inviti dal backoffice.
 */
export async function loadInvitation(id: string): Promise<WizardInvitation | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;
  const { data } = await supabase
    .from("invitations")
    .select("id, status, slug, updated_at, template_id, tier, content")
    .eq("id", id)
    .eq("owner_id", userId)
    .maybeSingle();
  const template = data ? getTemplate(data.template_id) : null;
  if (!data || !template) return null;
  const content = data.content as unknown as InvitationContent;
  return {
    id: data.id,
    status: data.status,
    slug: data.slug,
    updatedAt: data.updated_at,
    content: template.product === "invitation" ? { ...content, tier: data.tier ?? content.tier } : content,
    template,
  };
}

export function completeOnlySections(t: TemplateDefinition): string[] {
  return sectionCatalog(t.schema).filter((s) => s.tier === "complete").map((s) => s.type);
}
