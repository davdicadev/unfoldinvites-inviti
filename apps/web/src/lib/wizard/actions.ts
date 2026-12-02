"use server";

import { getLocale } from "next-intl/server";
import { z } from "zod";
import { createDraft, getTemplate, mainDay, type InvitationContent } from "@unfold/templates";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";
import { mediaProblems } from "./media-check";
import { completeOnlySections, loadInvitation, UUID, validatorFor } from "./server";

// ---------------------------------------------------------------------------
// Nuova bozza
// ---------------------------------------------------------------------------

export type StartState = { error?: "names" | "date" | "generic"; values?: { partner1: string; partner2: string; mainDate: string } } | undefined;

const startSchema = z.object({
  template: z.string().regex(/^[a-z0-9-]{2,40}$/),
  partner1: z.string().trim().min(1).max(24),
  partner2: z.string().trim().min(1).max(24),
  mainDate: z.iso.date(),
  dayCount: z.coerce.number().int().min(1).max(3),
  english: z.literal("on").optional(),
  tier: z.enum(["essential", "complete"]).optional(),
});

export async function createInvitation(_prev: StartState, formData: FormData): Promise<StartState> {
  const user = await getCurrentUser();
  if (!user) return { error: "generic" };
  // Dopo un errore il modulo ripropone quello che la coppia aveva scritto.
  const values = { partner1: String(formData.get("partner1") ?? "").slice(0, 24), partner2: String(formData.get("partner2") ?? "").slice(0, 24), mainDate: String(formData.get("mainDate") ?? "").slice(0, 10) };
  const parsed = startSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path[0]);
    return { values, error: fields.includes("partner1") || fields.includes("partner2") ? "names" : fields.includes("mainDate") ? "date" : "generic" };
  }
  const input = parsed.data;
  const today = new Date().toISOString().slice(0, 10);
  if (input.mainDate <= today) return { error: "date", values };
  const template = getTemplate(input.template);
  if (!template) return { error: "generic" };
  // Solo l'invito ha Essential e Complete; il Save the Date ha un giorno solo.
  const isInvitation = template.product === "invitation";
  if (isInvitation && !input.tier) return { error: "generic" };
  const tier = isInvitation ? input.tier : undefined;
  const dayCount = isInvitation ? input.dayCount : 1;

  // L'inglese come seconda lingua: con Complete e con il Save the Date (non con Essential).
  const languages: ("it" | "en")[] = input.english && tier !== "essential" ? ["it", "en"] : ["it"];
  const labels = languages.length > 1
    ? { before: { it: "Welcome party", en: "Welcome party" }, main: { it: "Il grande giorno", en: "The big day" }, after: { it: "Il giorno dopo", en: "The day after" } }
    : { before: "Welcome party", main: "Il grande giorno", after: "Il giorno dopo" };
  const content = createDraft(template, {
    partner1: input.partner1,
    partner2: input.partner2,
    mainDate: input.mainDate,
    dayCount,
    languages,
    tier,
    labels,
    completeOnly: completeOnlySections(template),
  });
  const { errors } = validatorFor(template)(content);
  if (errors.length) return { error: "generic" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invitations")
    .insert({
      product: template.product,
      tier: tier ?? null,
      template_id: template.id,
      content: content as unknown as NonNullable<Json>,
      languages,
      event_date: mainDay(content)?.date ?? null,
      event_end_date: content.days.at(-1)?.date ?? null,
    })
    .select("id")
    .single();
  if (error || !data) return { error: "generic" };
  redirect({ href: `/area/inviti/${data.id}/modifica/giorni`, locale: await getLocale() });
}

// ---------------------------------------------------------------------------
// Salvataggio automatico
// ---------------------------------------------------------------------------

export type SaveResult =
  | { ok: true; updatedAt: string }
  | { ok: false; reason: "invalid"; errors: { path: string; message: string }[] }
  | { ok: false; reason: "notFound" | "conflict" | "error" };

const MAX_CONTENT_BYTES = 200_000;

export async function saveContent(id: string, content: InvitationContent, expectedUpdatedAt: string): Promise<SaveResult> {
  if (!UUID.test(id)) return { ok: false, reason: "notFound" };
  if (JSON.stringify(content).length > MAX_CONTENT_BYTES) return { ok: false, reason: "invalid", errors: [{ path: "", message: "Contenuti troppo grandi" }] };
  const inv = await loadInvitation(id);
  if (!inv) return { ok: false, reason: "notFound" };
  // Il template e la versione dello schema non si cambiano da qui.
  if (content.template !== inv.content.template || content.schemaVersion !== inv.content.schemaVersion) {
    return { ok: false, reason: "invalid", errors: [{ path: "/template", message: "Template non modificabile" }] };
  }
  const isInvitation = inv.template.product === "invitation";
  // Il Save the Date non ha livelli: un tier nei contenuti non si salva.
  if (!isInvitation) delete content.tier;
  const { errors } = validatorFor(inv.template)(content);
  if (errors.length) return { ok: false, reason: "invalid", errors: errors.map(({ path, message }) => ({ path, message })) };

  const supabase = await createClient();
  const user = await getCurrentUser();
  // Foto: solo asset del template o foto caricate dall'utente in questo invito. Mai URL esterni.
  const badSrc = mediaProblems(content, `${user?.id}/${inv.id}/`);
  if (badSrc.length) return { ok: false, reason: "invalid", errors: badSrc.map((path) => ({ path, message: "Foto non valida" })) };
  // Musica: solo brani della libreria, ammessi dal livello dell'invito.
  const tier = content.tier ?? "complete";
  const music = content.music as { trackId?: string; src?: string; title?: string } | null | undefined;
  if (music && !(music.src ?? "").startsWith("assets/audio/")) {
    const track = UUID.test(music.trackId ?? "")
      ? (await supabase.from("music_tracks").select("id, title, storage_path, min_tier").eq("id", music.trackId!).maybeSingle()).data
      : null;
    const url = track ? supabase.storage.from("music").getPublicUrl(track.storage_path).data.publicUrl : null;
    if (!track || music.src !== url || (track.min_tier === "complete" && tier !== "complete")) {
      return { ok: false, reason: "invalid", errors: [{ path: "/music", message: "Brano non disponibile" }] };
    }
  }
  const { data, error } = await supabase
    .from("invitations")
    .update({
      content: content as unknown as NonNullable<Json>,
      tier: inv.status === "draft" && isInvitation ? tier : undefined,
      languages: content.languages,
      event_date: mainDay(content)?.date ?? null,
      event_end_date: content.days.at(-1)?.date ?? null,
    })
    .eq("id", id)
    // Se qualcuno ha salvato nel frattempo (un'altra scheda), non sovrascriviamo.
    .eq("updated_at", expectedUpdatedAt)
    .select("updated_at")
    .maybeSingle();
  if (error) return { ok: false, reason: "error" };
  if (!data) return { ok: false, reason: "conflict" };
  return { ok: true, updatedAt: data.updated_at };
}

// ---------------------------------------------------------------------------
// Link
// ---------------------------------------------------------------------------

const SLUG = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;

export type SlugCheck = "free" | "taken" | "invalid";

export async function checkSlug(id: string, slug: string): Promise<SlugCheck> {
  const s = slug.trim().toLowerCase();
  if (!SLUG.test(s) || s.includes("--") || !UUID.test(id)) return "invalid";
  const supabase = await createClient();
  const { data } = await supabase.rpc("slug_available", { p_slug: s, p_invitation: id });
  return data ? "free" : "taken";
}

export async function saveSlug(id: string, slug: string): Promise<SlugCheck | "saved"> {
  const check = await checkSlug(id, slug);
  if (check !== "free") return check;
  const supabase = await createClient();
  const { error } = await supabase.from("invitations").update({ slug: slug.trim().toLowerCase() }).eq("id", id);
  if (error) return error.code === "23505" || error.code === "23514" ? "taken" : "invalid";
  return "saved";
}
