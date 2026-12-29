"use server";

import { getTemplate, includedTemplate, sectionCatalog, switchTemplate, templates, type InvitationContent } from "@unfold/templates";
import { loadInvitation, validatorFor } from "@/lib/editor/server";
import { createClient } from "@/lib/supabase/server";
import { createIncluded } from "./included";

export type EnvelopeResult = { ok: true; adjusted: string[] } | { ok: false; reason: "closed" | "failed" };

/** Stessi contenuti in un'altra collezione. Online cambia solo dopo "Ripubblica". */
export async function changeEnvelope(id: string, templateId: string): Promise<EnvelopeResult> {
  const inv = await loadInvitation(id);
  const to = getTemplate(templateId);
  if (!inv || inv.template.product !== "invitation" || to?.product !== "invitation") return { ok: false, reason: "failed" };
  if (to.id === inv.template.id) return { ok: true, adjusted: [] };
  const { content, adjusted } = switchTemplate(inv.content, inv.template, to, validatorFor(to));
  const { errors } = validatorFor(to)(content);
  if (errors.length) {
    console.error("[busta] contenuti non validi", to.id, errors.slice(0, 5).map((e) => `${e.path} ${e.code}`));
    return { ok: false, reason: "failed" };
  }
  const supabase = await createClient();
  // Save the Date e Pop-Up non ancora online cambiano collezione con le loro modifiche; quelli che
  // la nuova collezione non ha si tolgono, e quelli che mancano si creano dopo (createIncluded).
  const { data: children } = await supabase.from("invitations").select("id, product, template_id, content").eq("parent_invitation_id", id).is("published_slug", null);
  const included = (children ?? []).flatMap((c) => {
    const old = getTemplate(c.template_id);
    const next = c.product === "invitation" ? null : includedTemplate(templates, to, c.product);
    if (!old || !next) return [];
    const switched = switchTemplate(c.content as unknown as InvitationContent, old, next, validatorFor(next)).content;
    return validatorFor(next)(switched).errors.length ? [] : [{ id: c.id, template: next.id, content: switched }];
  });
  const { error } = await supabase.rpc("change_envelope", { p_invitation: id, p_template: to.id, p_content: content as never, p_included: included as never });
  if (error) {
    if (error.message.includes("envelope_window_closed")) return { ok: false, reason: "closed" };
    console.error("[busta] cambio non riuscito", error.code);
    return { ok: false, reason: "failed" };
  }
  await createIncluded(id);
  const labels = Object.fromEntries(sectionCatalog(to.schema).map((s) => [s.type, s.label]));
  return { ok: true, adjusted: adjusted.map((type) => labels[type] ?? type) };
}
