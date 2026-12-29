"use server";

import { getTemplate } from "@unfold/templates";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { actionEmail } from "@/lib/email/action-email";
import { sendEmail } from "@/lib/email/send";
import { UUID } from "@/lib/editor/steps";
import type { Locale } from "@/i18n/config";
import { invitationContext } from "@/lib/invitations/context";
import { coupleNames, noticeTargets, writeNotice } from "@/lib/invitations/notice";
import { buildDraftContent, draftSchemaErrors, parseStartInput, type StartErrors } from "@/lib/invitations/start";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { reviewHash, reviewToken, reviewUrl } from "./review-link";
import { cleanWebsite, EMAIL_RE, SIGNATURE_MAX, STUDIO_NAME_MAX, WEDDINGS_PER_YEAR, ZONE_MAX } from "./rules";
import { studioSession } from "./server";

/** `error`: chiave dei messaggi pro.errors. */
export type ProResult = { ok: true } | { ok: false; error: string };
const no = (error = "generic"): ProResult => ({ ok: false, error });
const origin = () => process.env.APP_ORIGIN ?? "https://unfoldinvites.com";
const text = (form: FormData, k: string, max: number) => String(form.get(k) ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function studioFields(form: FormData) {
  const name = text(form, "name", STUDIO_NAME_MAX);
  const contact_email = text(form, "email", 254).toLowerCase();
  const zone = text(form, "zone", ZONE_MAX);
  const weddings = String(form.get("weddings") ?? "");
  const weddings_per_year = (WEDDINGS_PER_YEAR as readonly string[]).includes(weddings) ? weddings : null;
  if (!name) return "studioName" as const;
  if (!EMAIL_RE.test(contact_email)) return "email" as const;
  if (!zone) return "zone" as const;
  return { name, contact_email, zone, weddings_per_year };
}

/** WP-Benvenuto, primo passo: nasce lo studio, in attesa di approvazione. */
export async function createStudio(form: FormData): Promise<ProResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/pro/accesso");
  if (await studioSession()) return { ok: true };
  const fields = studioFields(form);
  if (typeof fields === "string") return no(fields);
  const supabase = await createClient();
  const { error } = await supabase.from("studios").insert(fields);
  if (error) return no();
  await saveOwnName(form);
  revalidatePath("/pro", "layout");
  return { ok: true };
}

async function saveOwnName(form: FormData) {
  const user = await getCurrentUser();
  const display_name = text(form, "person", 80);
  if (user && form.has("person")) await (await createClient()).from("profiles").update({ display_name: display_name || null }).eq("id", user.id);
}

/** Profilo dello studio (solo il titolare). */
export async function saveStudio(form: FormData): Promise<ProResult> {
  const s = await studioSession();
  if (!s) return no();
  await saveOwnName(form);
  if (s.owner) {
    const fields = studioFields(form);
    if (typeof fields === "string") return no(fields);
    const { error } = await s.supabase.from("studios").update(fields).eq("id", s.studio.id);
    if (error) return no();
  }
  revalidatePath("/pro", "layout");
  return { ok: true };
}

/** "Il mio marchio": firma e sito. Il logo passa da /api/pro/logo. */
export async function saveBrand(form: FormData): Promise<ProResult> {
  const s = await studioSession();
  if (!s?.owner) return no("owner");
  const website = cleanWebsite(String(form.get("website") ?? ""));
  if (website === null) return no("website");
  const { error } = await s.supabase.from("studios").update({ website: website || null, signature: text(form, "signature", SIGNATURE_MAX) || null }).eq("id", s.studio.id);
  if (error) return no();
  revalidatePath("/pro", "layout");
  return { ok: true };
}

export async function removeLogo(): Promise<ProResult> {
  const s = await studioSession();
  if (!s?.owner) return no("owner");
  const { error } = await s.supabase.from("studios").update({ logo_path: null }).eq("id", s.studio.id);
  if (error) return no();
  if (s.studio.logo_path) await s.supabase.storage.from("studio-logos").remove([s.studio.logo_path]);
  revalidatePath("/pro", "layout");
  return { ok: true };
}

// ---------- collaboratori ----------

export async function inviteMember(form: FormData): Promise<ProResult> {
  const s = await studioSession();
  if (!s?.owner) return no("owner");
  const email = text(form, "email", 254).toLowerCase();
  if (!EMAIL_RE.test(email)) return no("email");
  const role = form.get("role") === "viewer" ? "viewer" : "editor";
  const { error } = await s.supabase.rpc("studio_invite", { p_studio: s.studio.id, p_email: email, p_role: role });
  if (error) return no(error.message === "already_member" ? "alreadyMember" : error.message === "team_limit" ? "teamLimit" : "generic");
  revalidatePath("/pro/collaboratori");
  const [t, lang] = await Promise.all([getTranslations("pro.email"), getLocale()]);
  const studio = s.studio.name;
  try {
    await sendEmail(actionEmail({ to: email, lang, title: t("teamTitle", { studio }), body: [t("teamBody", { studio, email })], cta: t("teamCta"), url: `${origin()}/pro` }));
  } catch {
    return no("emailFailed");
  }
  return { ok: true };
}

export async function cancelInvite(email: string): Promise<ProResult> {
  const s = await studioSession();
  if (!s?.owner) return no("owner");
  const { error } = await s.supabase.from("studio_invites").delete().eq("studio_id", s.studio.id).eq("email", email);
  revalidatePath("/pro/collaboratori");
  return error ? no() : { ok: true };
}

export async function setMemberRole(userId: string, role: "editor" | "viewer"): Promise<ProResult> {
  const s = await studioSession();
  if (!s?.owner || !UUID.test(userId) || userId === s.user.id || !["editor", "viewer"].includes(role)) return no("owner");
  const { error } = await s.supabase.from("studio_members").update({ role }).eq("studio_id", s.studio.id).eq("user_id", userId);
  revalidatePath("/pro/collaboratori");
  return error ? no() : { ok: true };
}

export async function removeMember(userId: string): Promise<ProResult> {
  const s = await studioSession();
  if (!s?.owner || !UUID.test(userId) || userId === s.user.id) return no("owner");
  const { error } = await s.supabase.from("studio_members").delete().eq("studio_id", s.studio.id).eq("user_id", userId);
  revalidatePath("/pro/collaboratori");
  return error ? no() : { ok: true };
}

// ---------- codice partner ----------

/** Un invito partner diventa un codice regalo per una coppia che fa da sola. */
export async function createPartnerCode(): Promise<ProResult> {
  const s = await studioSession();
  if (!s?.owner) return no("owner");
  const { error } = await s.supabase.rpc("studio_create_code", { p_studio: s.studio.id });
  if (error) return no(error.message === "no_credits" ? "noCredits" : "generic");
  revalidatePath("/pro", "layout");
  return { ok: true };
}

// ---------- matrimoni ----------

export type NewWeddingState = { errors: StartErrors & { email?: "email" }; failed?: boolean };

/** WP-Nuovo: bozza Complete, un giorno, italiano; giorni e lingue si aggiungono nell'editor. */
export async function createWedding(_prev: NewWeddingState, form: FormData): Promise<NewWeddingState> {
  const s = await studioSession();
  if (!s?.editor || s.studio.status !== "partner") return { errors: {}, failed: true };
  const { data: catalog } = await s.supabase.from("templates").select("id").eq("product", "invitation").eq("is_published", true);
  const published = (catalog ?? []).map((t) => t.id).filter((id) => getTemplate(id)?.product === "invitation");
  form.set("tier", "complete");
  form.set("dayCount", "1");
  form.delete("languages");
  const { input, errors } = parseStartInput(form, published);
  const email = text(form, "email", 254).toLowerCase();
  if (!input || !EMAIL_RE.test(email)) return { errors: { ...errors, ...(!EMAIL_RE.test(email) && { email: "email" as const }) } };

  const template = getTemplate(input.templateId)!;
  const content = buildDraftContent(template, input);
  if (draftSchemaErrors(template, content).length) return { errors: {}, failed: true };
  const { data, error } = await s.supabase
    .from("invitations")
    .insert({
      studio_id: s.studio.id,
      owner_id: null,
      template_id: template.id,
      product: "invitation",
      tier: "complete",
      content: content as never,
      days: content.days as never,
      languages: content.languages,
      event_date: input.date,
      replies_to: form.get("replies") === "studio" ? "studio" : "both",
      show_brand: form.get("brand") === "on",
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[pro] invito non creato", error?.code);
    return { errors: {}, failed: true };
  }
  const { error: access } = await s.supabase.rpc("studio_set_couple", { p_invitation: data.id, p_email: email, p_mode: form.get("mode") === "edit" ? "edit" : "review" });
  if (access) console.error("[pro] sposi non collegati", access.code);
  redirect(`/app/inviti/${data.id}/modifica/giorni`);
}

async function studioInvitation(id: string) {
  const s = UUID.test(id) ? await studioSession() : null;
  if (!s?.editor) return null;
  const { data } = await s.supabase.from("invitations").select("id, content, notify_replies, published_slug, invitation_access(id, email, mode)").eq("id", id).eq("studio_id", s.studio.id).maybeSingle();
  return data && { ...s, inv: data, access: data.invitation_access[0] ?? null };
}

/** Accessi e risposte di un matrimonio (WP-Matrimonio). Vale subito, anche per un invito già online. */
export async function saveWedding(id: string, form: FormData): Promise<ProResult> {
  const w = await studioInvitation(id);
  if (!w) return no();
  const email = text(form, "email", 254).toLowerCase();
  if (!EMAIL_RE.test(email)) return no("email");
  const { error } = await w.supabase
    .from("invitations")
    .update({ replies_to: form.get("replies") === "studio" ? "studio" : "both", show_brand: form.get("brand") === "on" })
    .eq("id", id);
  const { error: access } = await w.supabase.rpc("studio_set_couple", { p_invitation: id, p_email: email, p_mode: form.get("mode") === "edit" ? "edit" : "review" });
  if (error || access) return no();
  if (w.inv.published_slug) {
    const ctx = await invitationContext(id);
    if (ctx) await writeNotice(id, noticeTargets(id, ctx, w.user, (await getLocale()) as Locale, coupleNames(w.inv.content))).catch(() => console.error("Avvisi non scritti", id));
  }
  revalidatePath(`/pro/matrimoni/${id}`);
  return { ok: true };
}

/** "Invia agli sposi", "Ricorda agli sposi" e, dopo delle modifiche, una nuova approvazione. */
export async function sendToCouple(id: string, again: boolean): Promise<ProResult> {
  const w = await studioInvitation(id);
  if (!w?.access) return no("noCouple");
  const token = await reviewToken(w.access.id);
  const { data, error } = await w.supabase.rpc("studio_send_review", { p_access: w.access.id, p_token_hash: reviewHash(token), p_again: again === true });
  if (error || !data?.[0]) return no(error?.message === "email_limit" ? "emailLimit" : error?.message === "studio_not_partner" ? "notPartner" : "generic");
  revalidatePath(`/pro/matrimoni/${id}`);
  const t = await getTranslations({ locale: "it", namespace: "pro.email" });
  const names = coupleNames(w.inv.content);
  const by = w.name ? `${w.name} · ${w.studio.name}` : w.studio.name;
  try {
    await sendEmail(
      actionEmail({
        to: data[0].email,
        lang: "it",
        title: t("reviewTitle", { names }),
        body: [t("reviewBody", { by }), ...(data[0].mode === "edit" ? [t("reviewEdit", { email: data[0].email })] : [])],
        cta: t("reviewCta"),
        url: await reviewUrl(w.access.id),
        foot: t("reviewFoot"),
      }),
    );
  } catch {
    return no("emailFailed");
  }
  return { ok: true };
}

/** Il link di approvazione da mandare a mano (WhatsApp). Solo se è già stato inviato. */
export async function reviewLinkOf(id: string): Promise<string | null> {
  const w = await studioInvitation(id);
  return w?.access ? reviewUrl(w.access.id) : null;
}

export async function resolveComment(commentId: string, done: boolean): Promise<ProResult> {
  const s = UUID.test(commentId) ? await studioSession() : null;
  if (!s?.editor) return no();
  const { data, error } = await s.supabase.from("review_comments").update({ status: done ? "resolved" : "open" }).eq("id", commentId).select("invitation_id");
  if (error || !data.length) return no();
  revalidatePath(`/pro/matrimoni/${data[0].invitation_id}`);
  return { ok: true };
}
