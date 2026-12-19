"use server";

import { getTemplate } from "@unfold/templates";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { buildDraftContent, draftSchemaErrors, parseStartInput, type StartErrors } from "./start";

export type StartState = { errors: StartErrors; failed?: boolean };

/** "Crea la bozza, gratis": crea l'invito in bozza e apre la bozza. */
export async function createDraftAction(_prev: StartState, form: FormData): Promise<StartState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/app/accesso?next=/app/inizia");

  // Solo i template pubblicati nel catalogo (RLS: visibili a tutti) e presenti nel codice.
  const { data: catalog } = await supabase.from("templates").select("id").eq("product", "invitation").eq("is_published", true);
  const published = (catalog ?? []).map((t) => t.id).filter((id) => getTemplate(id)?.product === "invitation");

  const { input, errors } = parseStartInput(form, published);
  if (!input) return { errors };

  const template = getTemplate(input.templateId)!;
  const content = buildDraftContent(template, input);
  const schemaErrors = draftSchemaErrors(template, content);
  if (schemaErrors.length) {
    console.error("[inizia] bozza non valida per lo schema", input.templateId, schemaErrors);
    return { errors: {}, failed: true };
  }

  const { data, error } = await supabase
    .from("invitations")
    .insert({
      template_id: template.id,
      product: "invitation",
      tier: input.tier,
      content: content as never,
      days: content.days as never,
      languages: content.languages,
      event_date: input.date,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[inizia] inserimento non riuscito", error?.code);
    return { errors: {}, failed: true };
  }

  await supabase.from("funnel_events").insert({
    invitation_id: data.id,
    event: "draft.created",
    props: { template: template.id, tier: input.tier, days: input.dayCount, languages: input.languages.length },
  });

  redirect(`/app/inviti/${data.id}/modifica/giorni`);
}
