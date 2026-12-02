"use server";

import { sampleContent } from "@unfold/templates";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { loadInvitation, UUID, validatorFor } from "@/lib/wizard/server";
import { mediaProblems } from "@/lib/wizard/media-check";
import { hashPin } from "./pin";
import { rsvpConfig } from "./rsvp";
import { uploadSite } from "./site";
import { activate } from "./worker-client";

export type Readiness = {
  /** Informazioni che mancano: la pubblicazione è bloccata finché non ci sono. */
  missing: { path: string; section: string | null }[];
  /** Pagine con testi o foto d'esempio: si può pubblicare comunque. */
  samples: { index: number; type: string; photos: boolean; texts: number }[];
  noSlug: boolean;
};

export type PublishResult =
  | { ok: true; slug: string }
  | { ok: false; reason: "invalid" | "used" | "expired" | "product" | "tooMany" | "incomplete" | "samples" | "slugLimit" | "slugTaken" | "notFound" | "alreadyPublished" | "error"; readiness?: Readiness };

/** Cosa manca per pubblicare: lo mostra la pagina "Pubblicate". */
export async function checkReadiness(id: string): Promise<Readiness | null> {
  const inv = await loadInvitation(id);
  if (!inv) return null;
  const { errors, missing } = validatorFor(inv.template)(inv.content);
  const sectionOf = (path: string) => {
    const m = path.match(/^\/sections\/(\d+)/);
    return m ? (inv.content.sections[Number(m[1])]?.type ?? null) : null;
  };
  return {
    missing: [...errors, ...missing].map((e) => ({ path: e.path, section: sectionOf(e.path) })),
    samples: sampleContent(inv.content, inv.template.demo),
    noSlug: !inv.slug,
  };
}

/**
 * Pubblica (con codice regalo) o ripubblica un invito.
 * 1. controlla i contenuti; 2. carica i file su R2 (non ancora visibili);
 * 3. usa il codice nel database (operazione atomica); 4. rende online link e vecchi link.
 * Se il punto 4 non riesce, l'invito risulta pubblicato e "Ripubblica" lo rimette online.
 */
export async function publishInvitation(id: string, code: string | null, acceptSamples: boolean): Promise<PublishResult> {
  const user = await getCurrentUser();
  if (!user || !UUID.test(id)) return { ok: false, reason: "notFound" };
  const inv = await loadInvitation(id);
  if (!inv) return { ok: false, reason: "notFound" };

  const readiness = (await checkReadiness(id))!;
  if (readiness.noSlug || readiness.missing.length) return { ok: false, reason: "incomplete", readiness };
  // I contenuti si possono scrivere anche fuori dal wizard: le foto si ricontrollano qui.
  if (mediaProblems(inv.content, `${user.id}/${inv.id}/`).length) return { ok: false, reason: "error" };
  if (readiness.samples.length && !acceptSamples) return { ok: false, reason: "samples", readiness };

  const supabase = await createClient();
  const { data: row } = await supabase.from("invitations").select("pin").eq("id", id).single();

  if (inv.status === "draft") {
    if (!code?.trim()) return { ok: false, reason: "invalid" };
    // Controllo del codice (conta gli errori, non lo consuma): niente caricamenti per codici sbagliati.
    const { data: check } = await supabase.rpc("check_gift_code", { p_invitation: id, p_code: code });
    if (check !== "ok") return { ok: false, reason: (check ?? "error") as "invalid" };
    // Prima i file (invisibili finché non si attiva), poi il codice: un codice valido
    // non si consuma mai per un invito che non è riuscito ad andare online.
    try {
      await uploadSite({ id, template: inv.template, content: inv.content });
    } catch (e) {
      console.error("[pubblicazione] caricamento", e);
      return { ok: false, reason: "error" };
    }
  }

  const rpc = inv.status === "draft"
    ? await supabase.rpc("publish_invitation", { p_invitation: id, p_code: code ?? "" })
    : await supabase.rpc("republish_invitation", { p_invitation: id });
  const result = rpc.data as { ok: boolean; reason?: string; slug: string; oldSlugs: string[]; expiresAt: string; version: number } | null;
  if (rpc.error || !result) return { ok: false, reason: "error" };
  if (!result.ok) return { ok: false, reason: (result.reason ?? "error") as PublishResult extends { reason: infer R } ? R : never };

  try {
    if (inv.status !== "draft") await uploadSite({ id, template: inv.template, content: inv.content });
    await activate({
      id,
      slug: result.slug,
      oldSlugs: result.oldSlugs,
      expiresAt: result.expiresAt,
      lang: inv.content.languages[0],
      version: result.version,
      pin: row?.pin ? hashPin(row.pin) : null,
      rsvp: rsvpConfig(inv.content),
    });
  } catch (e) {
    console.error("[pubblicazione] attivazione", e);
    return { ok: false, reason: "error" };
  }
  return { ok: true, slug: result.slug };
}

/** Click su "Acquista": nell'MVP porta alla lista d'attesa e si conta come metrica. */
export async function recordPurchaseClick(id: string, wantsEmail: boolean): Promise<boolean> {
  const inv = await loadInvitation(id);
  if (!inv) return false;
  const supabase = await createClient();
  const { error } = await supabase.from("waitlist_events").insert({
    product: inv.template.product,
    tier: inv.content.tier ?? null,
    template_id: inv.template.id,
    invitation_id: inv.id,
    wants_email: wantsEmail,
  });
  return !error;
}

/** PIN facoltativo dell'invito (4-6 cifre). Vale dalla prossima pubblicazione. */
export async function savePin(id: string, pin: string | null): Promise<boolean> {
  if (!UUID.test(id) || (pin !== null && !/^\d{4,6}$/.test(pin))) return false;
  const supabase = await createClient();
  const { error } = await supabase.from("invitations").update({ pin }).eq("id", id);
  return !error;
}
