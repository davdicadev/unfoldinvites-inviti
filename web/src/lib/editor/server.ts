import "server-only";
import {
  validatorFor as compiledValidatorFor,
  getTemplate,
  sectionCatalog,
  setLanguages,
  type InvitationContent,
  type SectionInfo,
  type TemplateDefinition,
} from "@unfold/templates";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "./steps";

/** Validatore del template, con il codice generato in anticipo (su Cloudflare Workers non si genera codice). */
export function validatorFor(t: TemplateDefinition) {
  return compiledValidatorFor(t);
}

export type EditorInvitation = {
  id: string;
  status: string;
  slug: string | null;
  updatedAt: string;
  tier: "essential" | "complete";
  /** Codice usato (o, più avanti, pagato): la versione non si cambia più. */
  unlocked: boolean;
  content: InvitationContent;
  template: TemplateDefinition;
};

/** Un invito che l'utente può leggere (RLS: sposi proprietari, studio, sposi collegati). */
export async function loadInvitation(id: string): Promise<EditorInvitation | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("invitations")
    .select("id, status, slug, updated_at, template_id, tier, content, unlocked_at")
    .eq("id", id)
    .maybeSingle();
  const template = data ? getTemplate(data.template_id) : null;
  if (!data || !template) return null;
  const content = data.content as unknown as InvitationContent;
  return {
    id: data.id,
    status: data.status,
    slug: data.slug,
    updatedAt: data.updated_at,
    tier: data.tier,
    unlocked: !!data.unlocked_at,
    // La versione vera è la colonna del database.
    content: template.product === "invitation" ? { ...content, tier: data.tier } : content,
    template,
  };
}

export type SectionDefault = { type: string; [key: string]: unknown };

/**
 * Contenuti di partenza di una sezione aggiunta: quelli d'esempio del template,
 * ridotti alle lingue dell'invito.
 */
export function sectionDefaults(t: TemplateDefinition, languages: InvitationContent["languages"]): Record<string, SectionDefault> {
  const out: Record<string, SectionDefault> = {};
  for (const s of t.demo.sections) {
    if (out[s.type]) continue;
    const rest: Record<string, unknown> = { ...s };
    delete rest.id;
    delete rest.day;
    delete rest.enabled;
    const reduced = setLanguages({ languages: [], sections: [rest] } as unknown as InvitationContent, languages);
    out[s.type] = reduced.sections[0] as SectionDefault;
  }
  return out;
}

export function catalogFor(t: TemplateDefinition): SectionInfo[] {
  return sectionCatalog(t.schema);
}
