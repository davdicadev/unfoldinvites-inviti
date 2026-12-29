"use server";

import type { InvitationContent } from "@unfold/templates";
import { getLocale } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { loadInvitation, validatorFor } from "@/lib/editor/server";
import { mediaProblems, uploadRefs } from "@/lib/editor/media-check";
import { checkedMusic } from "@/lib/editor/music-check";
import { UUID } from "@/lib/editor/steps";
import { createIncluded } from "@/lib/invitations/included";
import { brandOf, invitationContext } from "@/lib/invitations/context";
import { coupleNames, expiryTargets, noticeTargets, writeNotice } from "@/lib/invitations/notice";
import { writeReminder } from "./expiry";
import { writePublication } from "./publish";
import { publishStore } from "./store";

export type GiftCodeStatus = "valid" | "unknown" | "used" | "expired" | "wrong_product" | "tier_too_low";
export type GiftCodeCheck =
  | { status: GiftCodeStatus; tier: "essential" | "complete" | null; source: "waitlist" | "referral" | "partner" | null }
  | { status: "limit" | "format" | "unlocked" | "failed"; tier: null; source: null };

/** Stesso formato del database (gift_codes.code). */
const CODE = /^UNFOLD-[A-Z0-9]{4,12}$/;
const normalize = (code: string) => code.trim().toUpperCase();

/** Come mark_published: 12 mesi dopo l'evento, a mezzanotte UTC. */
function expiryOf(eventDate: string | null): string | null {
  if (!eventDate) return null;
  const d = new Date(`${eventDate}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString();
}

const fail = (status: "limit" | "format" | "unlocked" | "failed"): GiftCodeCheck => ({ status, tier: null, source: null });

/** Verifica immediata, mentre gli sposi scrivono il codice: non lo consuma (conta come tentativo). */
export async function checkGiftCode(id: string, rawCode: string): Promise<GiftCodeCheck> {
  const code = normalize(rawCode);
  if (!UUID.test(id) || !CODE.test(code)) return fail("format");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_gift_code", { p_invitation: id, p_code: code });
  if (error) {
    if (error.message.includes("gift_code_limit")) return fail("limit");
    if (error.message.includes("already_unlocked")) return fail("unlocked");
    return fail("failed");
  }
  const row = data?.[0];
  if (!row) return fail("failed");
  return { status: row.status as GiftCodeStatus, tier: row.tier, source: row.source };
}

export type PublishResult =
  | { ok: true }
  | { ok: false; reason: "notFound" | "noSlug" | "invalid" | "needCode" | "notApproved" | "noCredits" | "notPartner" | "upload" | "failed" | "slugChanged" }
  | { ok: false; reason: "code"; code: GiftCodeCheck };

/**
 * "Pubblica il nostro invito": controlla indirizzo e contenuti, usa il codice regalo se
 * l'invito non è ancora sbloccato, scrive l'invito su R2 e lo segna online.
 * Si può ripetere ("Ripubblica"): il link resta lo stesso, senza un altro codice.
 */
export async function publishInvitation(id: string, rawCode: string | null): Promise<PublishResult> {
  if (!UUID.test(id)) return { ok: false, reason: "notFound" };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { ok: false, reason: "notFound" };
  let inv = await loadInvitation(id);
  if (!inv) return { ok: false, reason: "notFound" };

  // Prima i controlli che non consumano il codice.
  if (!inv.slug) return { ok: false, reason: "noSlug" };
  if (validatorFor(inv.template)(inv.content).errors.length) return { ok: false, reason: "invalid" };

  const { data: row } = await supabase.from("invitations").select("unlocked_at, published_slug, published_content, event_date").eq("id", id).maybeSingle();
  const ctx = await invitationContext(id);
  if (!row || !ctx) return { ok: false, reason: "notFound" };
  // Un invito preparato da uno studio lo pubblica lo studio: serve l'approvazione degli sposi e un invito partner.
  if (ctx.studio && ctx.role !== "studio") return { ok: false, reason: "notFound" };
  if (!row.unlocked_at && ctx.studio) {
    const { error } = await supabase.rpc("studio_unlock", { p_invitation: id });
    if (error) {
      const reason = ({ not_approved: "notApproved", no_credits: "noCredits", studio_not_partner: "notPartner" } as const)[error.message];
      return { ok: false, reason: reason ?? "failed" };
    }
  } else if (!row.unlocked_at) {
    const code = rawCode ? normalize(rawCode) : "";
    if (!CODE.test(code)) return { ok: false, reason: "needCode" };
    const { data: status, error } = await supabase.rpc("redeem_gift_code", { p_invitation: id, p_code: code });
    if (error) {
      if (error.message.includes("gift_code_limit")) return { ok: false, reason: "code", code: fail("limit") };
      if (!error.message.includes("already_unlocked")) return { ok: false, reason: "failed" };
    } else if (status !== "valid") {
      return { ok: false, reason: "code", code: { status: status as GiftCodeStatus, tier: null, source: null } };
    }
    // Con il Complete arrivano anche Save the Date e 3D Pop-Up.
    await createIncluded(id);
    // Il codice può aver portato la bozza a Complete: si rilegge.
    inv = await loadInvitation(id);
    if (!inv?.slug) return { ok: false, reason: "failed" };
  }

  // I contenuti possono essere arrivati al database senza passare dall'editor: foto e musica si ricontrollano.
  if (mediaProblems(inv.content, id).length) return { ok: false, reason: "invalid" };
  const music = await checkedMusic(supabase, inv.content, inv.template.product === "invitation" ? inv.tier : undefined);
  // Un brano ritirato dalla libreria non blocca chi ripubblica: resta quello già online, scelto quando si poteva.
  const content = "content" in music ? music.content : row.published_content && JSON.stringify((row.published_content as { music?: unknown }).music) === JSON.stringify(inv.content.music) ? inv.content : null;
  if (!content) return { ok: false, reason: "invalid" };
  const oldPhotos = row.published_content ? [...uploadRefs(row.published_content as unknown as InvitationContent, id)] : [];

  try {
    await writePublication({ template: inv.template, content, invitationId: id, slug: inv.slug, previousSlug: row.published_slug, expiresAt: expiryOf(row.event_date), oldPhotos, brand: brandOf(ctx.studio, ctx.showBrand, (path) => path) });
  } catch (e) {
    console.error("Pubblicazione non riuscita", id, e instanceof Error ? e.message : e);
    return { ok: false, reason: "upload" };
  }
  // Save the Date e Pop-Up non hanno risposte.
  if (inv.template.product === "invitation") {
    const targets = noticeTargets(id, ctx, { email: claims.claims.email ?? null }, (await getLocale()) as Locale, coupleNames(content));
    await writeNotice(id, targets).catch(() => console.error("Avvisi non scritti", id));
    await writeReminder(await publishStore(), id, expiryTargets(id, ctx, claims.claims.email ?? null, (await getLocale()) as Locale, coupleNames(content)), expiryOf(row.event_date)).catch(() => console.error("Promemoria non scritto", id));
  }
  const { error } = await supabase.rpc("mark_published", { p_invitation: id, p_slug: inv.slug });
  if (error) return { ok: false, reason: error.message.includes("publish_slug_changed") ? "slugChanged" : "failed" };
  return { ok: true };
}

export type UnlockResult = { ok: true; tier: "essential" | "complete" } | { ok: false; reason: "notFound" | "failed" } | { ok: false; reason: "code"; code: GiftCodeCheck };

/**
 * Codice regalo usato prima di pubblicare (decisione del 28/12/2026): l'invito si sblocca
 * e, con il Complete, si creano subito Save the Date e 3D Pop-Up. Si pubblica quando si vuole.
 */
export async function unlockInvitation(id: string, rawCode: string): Promise<UnlockResult> {
  const code = normalize(rawCode);
  if (!UUID.test(id)) return { ok: false, reason: "notFound" };
  if (!CODE.test(code)) return { ok: false, reason: "code", code: fail("format") };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { ok: false, reason: "notFound" };
  const { data: status, error } = await supabase.rpc("redeem_gift_code", { p_invitation: id, p_code: code });
  if (error) {
    if (error.message.includes("gift_code_limit")) return { ok: false, reason: "code", code: fail("limit") };
    if (error.message.includes("already_unlocked")) return { ok: false, reason: "code", code: fail("unlocked") };
    if (error.message.includes("publish_not_allowed")) return { ok: false, reason: "notFound" };
    return { ok: false, reason: "failed" };
  }
  if (status !== "valid") return { ok: false, reason: "code", code: { status: status as GiftCodeStatus, tier: null, source: null } };
  await createIncluded(id);
  const { data: row } = await supabase.from("invitations").select("tier").eq("id", id).maybeSingle();
  return { ok: true, tier: row?.tier ?? "essential" };
}

/** Verifica immediata di un codice Complete per passare da Essential a Complete (non lo consuma). */
export async function checkUpgradeCode(id: string, rawCode: string): Promise<GiftCodeCheck> {
  const code = normalize(rawCode);
  if (!UUID.test(id) || !CODE.test(code)) return fail("format");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_upgrade_code", { p_invitation: id, p_code: code });
  if (error) return fail(error.message.includes("gift_code_limit") ? "limit" : "failed");
  const row = data?.[0];
  if (!row) return fail("failed");
  return { status: row.status as GiftCodeStatus, tier: row.tier, source: row.source };
}

export type UpgradeResult = { ok: true } | { ok: false; reason: "notAllowed" | "failed" } | { ok: false; reason: "code"; code: GiftCodeCheck };

/**
 * "Passate a Complete" con un codice Complete (prima di Stripe). Poi, come per ogni Complete,
 * nascono Save the Date e 3D Pop-Up. Le sezioni nuove vanno online con "Ripubblica".
 */
export async function upgradeInvitation(id: string, rawCode: string): Promise<UpgradeResult> {
  const code = normalize(rawCode);
  if (!UUID.test(id)) return { ok: false, reason: "notAllowed" };
  if (!CODE.test(code)) return { ok: false, reason: "code", code: fail("format") };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { ok: false, reason: "notAllowed" };
  const { data: status, error } = await supabase.rpc("upgrade_with_gift_code", { p_invitation: id, p_code: code });
  if (error) {
    if (error.message.includes("gift_code_limit")) return { ok: false, reason: "code", code: fail("limit") };
    if (error.message.includes("upgrade_not_allowed")) return { ok: false, reason: "notAllowed" };
    return { ok: false, reason: "failed" };
  }
  if (status !== "valid") return { ok: false, reason: "code", code: { status: status as GiftCodeStatus, tier: null, source: null } };
  await createIncluded(id);
  return { ok: true };
}
