"use server";

import { mainDay, type InvitationContent } from "@unfold/templates";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { mediaProblems, PHOTO_BUCKET, uploadRefs } from "./media-check";
import { LIBRARY } from "./music";
import { loadInvitation, validatorFor } from "./server";
import { UUID } from "./steps";

export type SaveResult =
  | { ok: true; updatedAt: string }
  | { ok: false; reason: "invalid"; errors: { path: string; message: string }[] }
  | { ok: false; reason: "notFound" | "conflict" | "error" };

const MAX_CONTENT_BYTES = 200_000;

/** Salvataggio automatico della bozza. Controlla tutto: la richiesta arriva dal browser. */
export async function saveContent(id: string, content: InvitationContent, expectedUpdatedAt: string): Promise<SaveResult> {
  if (!UUID.test(id) || !content || typeof content !== "object") return { ok: false, reason: "notFound" };
  if (JSON.stringify(content).length > MAX_CONTENT_BYTES) {
    return { ok: false, reason: "invalid", errors: [{ path: "", message: "Contenuti troppo grandi" }] };
  }
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { ok: false, reason: "notFound" };

  const inv = await loadInvitation(id);
  if (!inv) return { ok: false, reason: "notFound" };
  // Template e versione dello schema non si cambiano da qui.
  if (content.template !== inv.content.template || content.schemaVersion !== inv.content.schemaVersion) {
    return { ok: false, reason: "invalid", errors: [{ path: "/template", message: "Template non modificabile" }] };
  }
  const isInvitation = inv.template.product === "invitation";
  const tier = isInvitation ? (content.tier === "essential" ? "essential" : "complete") : undefined;
  // Dopo la pubblicazione la versione resta quella sbloccata.
  if (isInvitation && inv.status !== "draft" && tier !== inv.tier) {
    return { ok: false, reason: "invalid", errors: [{ path: "/tier", message: "Versione non modificabile" }] };
  }

  // Musica: titolo e file si prendono dalla libreria, mai dal browser. Essential: solo brani base.
  const music = content.music as { trackId?: string } | null | undefined;
  if (music && typeof music.trackId === "string" && UUID.test(music.trackId)) {
    const { data: track } = await supabase.from("music_tracks").select("title, file_path, is_basic").eq("id", music.trackId).eq("is_published", true).maybeSingle();
    if (!track) return { ok: false, reason: "invalid", errors: [{ path: "/music", message: "Brano non disponibile" }] };
    if (tier === "essential" && !track.is_basic) return { ok: false, reason: "invalid", errors: [{ path: "/music", message: "Brano incluso in Complete" }] };
    content = { ...content, music: { trackId: music.trackId, src: `${LIBRARY}${track.file_path}`, title: track.title } } as InvitationContent;
  } else if (music && !(typeof (music as { src?: unknown }).src === "string" && String((music as { src: string }).src).startsWith("assets/"))) {
    // Altrimenti solo il brano di prova del template (o nessuna musica).
    return { ok: false, reason: "invalid", errors: [{ path: "/music", message: "Brano non disponibile" }] };
  }

  const { errors } = validatorFor(inv.template)(content);
  if (errors.length) return { ok: false, reason: "invalid", errors: errors.map(({ path, message }) => ({ path, message })) };

  const badSrc = mediaProblems(content, inv.id);
  if (badSrc.length) return { ok: false, reason: "invalid", errors: badSrc.map((path) => ({ path, message: "Foto non valida" })) };

  const { data, error } = await supabase
    .from("invitations")
    .update({
      content: content as unknown as NonNullable<Json>,
      days: content.days as unknown as NonNullable<Json>,
      tier,
      languages: content.languages,
      event_date: mainDay(content)?.date ?? null,
    })
    .eq("id", id)
    // Se nel frattempo ha salvato qualcun altro (un'altra scheda), non sovrascriviamo.
    .eq("updated_at", expectedUpdatedAt)
    .select("updated_at")
    .maybeSingle();
  if (error) {
    console.error("[editor] salvataggio non riuscito", error.code);
    return { ok: false, reason: "error" };
  }
  if (!data) return { ok: false, reason: "conflict" };

  // Le foto tolte dall'invito si cancellano davvero (sono dati personali). Solo dopo un
  // salvataggio riuscito, e solo quelle che c'erano prima e ora non ci sono più.
  const now = uploadRefs(content, inv.id);
  const removed = [...uploadRefs(inv.content, inv.id)].filter((p) => !now.has(p));
  if (removed.length) {
    const { error: rmError } = await supabase.storage.from(PHOTO_BUCKET).remove(removed);
    if (rmError) console.error("[editor] foto non cancellate", rmError.message);
  }
  return { ok: true, updatedAt: data.updated_at };
}
