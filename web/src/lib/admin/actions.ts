"use server";

import { getTemplate, type InvitationContent } from "@unfold/templates";
import { revalidatePath } from "next/cache";
import { actionEmail } from "@/lib/email/action-email";
import { sendEmail } from "@/lib/email/send";
import { registerCode } from "@/lib/launch/gift-link";
import { brevoContacts } from "@/lib/launch/brevo";
import { brandOf, invitationContext } from "@/lib/invitations/context";
import { writePublication } from "@/lib/publish/publish";
import { giftCodeEmail } from "./emails";
import { adminSession } from "./server";

/** Esito mostrato all'admin accanto al pulsante. Il backoffice è solo in italiano. */
export type AdminResult = { ok: boolean; message: string };
const DENIED: AdminResult = { ok: false, message: "Sessione scaduta: rifate l'accesso." };
const done = (message: string): AdminResult => {
  revalidatePath("/admin", "layout");
  return { ok: true, message };
};
const failed = (message: string): AdminResult => ({ ok: false, message });

type Session = NonNullable<Awaited<ReturnType<typeof adminSession>>>;

async function assignAndSend({ supabase }: Session, entry: string): Promise<"sent" | "noEmail" | "failed"> {
  const { data, error } = await supabase.rpc("admin_assign_code", { p_entry: entry });
  const row = data?.[0];
  if (error || !row) return "failed";
  try {
    await sendEmail(giftCodeEmail({ to: row.email, name: row.name, code: row.code, locale: row.locale, expiresAt: row.expires_at, origin: process.env.APP_ORIGIN ?? "https://unfoldinvites.com" }));
    return "sent";
  } catch {
    return "noEmail";
  }
}

/** "Invia codice": crea il codice (o riprende quello valido) e lo manda per email. */
export async function sendCode(entry: string): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  const r = await assignAndSend(s, entry);
  if (r === "sent") return done("Codice inviato.");
  return r === "noEmail" ? { ...done("Codice creato, ma l'email non è partita: riprovate da Lista d'attesa."), ok: false } : failed("Codice non creato.");
}

/** "Assegna N posti": i primi N della coda. */
export async function assignSeats(count: number): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  if (!Number.isInteger(count) || count < 1 || count > 20) return failed("Da 1 a 20 posti alla volta.");
  const { data, error } = await s.supabase.rpc("admin_waitlist", { p_waiting: true, p_search: "", p_limit: count, p_offset: 0 });
  if (error) return failed("Coda non disponibile.");
  const tally = { sent: 0, noEmail: 0, failed: 0 };
  for (const row of data) tally[await assignAndSend(s, row.id)]++;
  if (!data.length) return failed("Nessuno in coda.");
  const problems = tally.noEmail + tally.failed;
  return { ...done(`${tally.sent} codici inviati.${problems ? ` ${problems} da ricontrollare in Lista d'attesa.` : ""}`), ok: !problems };
}

export async function saveSettings(form: FormData): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  const n = (k: string) => Number(form.get(k));
  const { error } = await s.supabase.from("launch_settings").update({ seats: n("seats"), referral_goal: n("referral_goal"), code_days: n("code_days") }).eq("id", true);
  return error ? failed("Valori non validi.") : done("Salvato.");
}

/** Copia gli iscritti confermati della lista Brevo. */
export async function syncWaitlist(): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  try {
    const rows = await brevoContacts();
    if (!rows) return failed("Lista Brevo non collegata in questo ambiente.");
    let count = 0;
    for (let i = 0; i < rows.length; i += 1000) {
      const { data, error } = await s.supabase.rpc("admin_sync_waitlist", { p_rows: rows.slice(i, i + 1000) as never });
      if (error) throw new Error(error.message);
      count += data;
    }
    return done(`${count} iscritti aggiornati.`);
  } catch (e) {
    console.error("[admin] sincronizzazione non riuscita", e instanceof Error ? e.message : "");
    return failed("Brevo non ha risposto. Riprovate tra poco.");
  }
}

export async function createCodes(form: FormData): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  const { data, error } = await s.supabase.rpc("admin_create_codes", {
    p_tier: form.get("tier") as "essential" | "complete",
    p_source: form.get("source") as "waitlist" | "referral" | "partner",
    p_count: Number(form.get("count")),
    p_expires: String(form.get("expires")),
    p_note: String(form.get("note") ?? "").slice(0, 300),
  });
  if (error) return failed("Controllate quantità (1-200) e scadenza (da domani a due anni).");
  return done(data.length === 1 ? `Codice creato: ${data[0]}` : `${data.length} codici creati.`);
}

export async function revokeCode(id: string): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  const { error } = await s.supabase.rpc("admin_revoke_code", { p_id: id });
  return error ? failed("Non si può revocare.") : done("Codice revocato.");
}

/** Rigenera la pagina online con gli ultimi contenuti pubblicati (per esempio dopo una correzione al template). */
export async function republish(id: string): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  const { data: inv } = await s.supabase.from("invitations").select("published_slug, published_content, published_template, expires_at").eq("id", id).maybeSingle();
  const template = getTemplate(inv?.published_template ?? "");
  if (!inv?.published_slug || !inv.published_content || !template) return failed("Serve una nuova pubblicazione degli sposi.");
  const ctx = await invitationContext(id);
  try {
    await writePublication({
      template,
      content: inv.published_content as unknown as InvitationContent,
      invitationId: id,
      slug: inv.published_slug,
      previousSlug: null,
      expiresAt: inv.expires_at,
      keepGuests: true,
      brand: brandOf(ctx?.studio, !!ctx?.showBrand, (path) => path),
    });
  } catch (e) {
    console.error("[admin] ripubblicazione non riuscita", id, e instanceof Error ? e.message : e);
    return failed("Ripubblicazione non riuscita.");
  }
  await s.supabase.rpc("log_admin_action", { p_action: "invitation.republish", p_target_table: "invitations", p_target_id: id });
  return done("Ripubblicato.");
}

export async function setReview(id: string, status: "approved" | "rejected" | "pending"): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  const { data, error } = await s.supabase.from("reviews").update({ status }).eq("id", id).eq("consent_publish", true).select("id");
  if (error || !data.length) return failed("Non salvato: manca il consenso?");
  await s.supabase.rpc("log_admin_action", { p_action: `review.${status}`, p_target_table: "reviews", p_target_id: id });
  return done("Salvato.");
}

type CatalogTable = "templates" | "music_tracks";
type CatalogFlag = "is_published" | "is_featured" | "is_basic";

export async function setCatalogFlag(table: CatalogTable, id: string, flag: CatalogFlag, on: boolean): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  const allowed = table === "templates" ? ["is_published", "is_featured"] : table === "music_tracks" ? ["is_published", "is_basic"] : [];
  if (!allowed.includes(flag) || typeof on !== "boolean") return failed("Non valido.");
  const { error } = await s.supabase.from(table).update({ [flag]: on } as never).eq("id", id);
  if (error) return failed("Non salvato. Un brano si pubblica solo con i diritti verificati.");
  await s.supabase.rpc("log_admin_action", { p_action: `catalog.${flag}`, p_target_table: table, p_target_id: id, p_details: { on } });
  return done("Salvato.");
}

/** Sposta di un posto nell'ordine del catalogo. */
export async function moveInCatalog(table: CatalogTable, id: string, delta: -1 | 1): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  if (table !== "templates" && table !== "music_tracks") return failed("Non valido.");
  const { data } = await s.supabase.from(table).select("id").order("sort_order").order("id");
  const ids = (data ?? []).map((r) => r.id as string);
  const i = ids.indexOf(id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= ids.length) return failed("È già in fondo alla lista.");
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const results = await Promise.all(ids.map((row, n) => s.supabase.from(table).update({ sort_order: n + 1 }).eq("id", row)));
  return results.some((r) => r.error) ? failed("Ordine non salvato.") : done("Ordine salvato.");
}

/** Dopo il caricamento del file dal browser: registra il brano, non ancora pubblicato. */
export async function addTrack(p: { file: string; title: string; mood: string; seconds: number; basic: boolean; rights: boolean }): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  if (!p.rights) return failed("Servono i diritti verificati.");
  const { data: last } = await s.supabase.from("music_tracks").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  const { error } = await s.supabase.from("music_tracks").insert({
    title: p.title.trim().slice(0, 120),
    mood: p.mood.trim().slice(0, 60) || null,
    file_path: p.file,
    duration_seconds: Math.max(1, Math.round(p.seconds)),
    is_basic: p.basic === true,
    rights_verified: true,
    sort_order: (last?.[0]?.sort_order ?? 0) + 1,
  });
  if (error) return failed("Brano non salvato.");
  await s.supabase.rpc("log_admin_action", { p_action: "music.add", p_target_table: "music_tracks", p_target_id: p.file });
  return done("Brano caricato: pubblicatelo quando siete pronti.");
}

// ---------- wedding planner ----------

/** Approva uno studio come partner: inviti di partenza, codice per le coppie, email. */
export async function approveStudio(id: string, form: FormData): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  const credits = Number(form.get("credits"));
  const { data: email, error } = await s.supabase.rpc("admin_approve_studio", { p_studio: id, p_credits: credits, p_code: code });
  if (error) return failed(error.code === "23505" ? "Codice già usato: sceglietene un altro." : error.code === "22023" ? "Codice di 4-20 lettere o numeri e da 0 a 100 inviti." : "Studio non approvato.");
  const problems: string[] = [];
  await registerCode(code.toLowerCase()).catch(() => problems.push("il codice non è ancora attivo sulla landing"));
  try {
    await sendEmail(
      actionEmail({
        to: email,
        lang: "it",
        title: "Benvenuti in Unfold Pro",
        body: [
          "La vostra richiesta è approvata: da oggi potete preparare gli inviti per le vostre coppie.",
          ...(credits > 0 ? [`Avete ${credits} inviti partner. Se ne usa uno solo quando un invito va online.`] : ["Per pubblicare servono gli inviti partner: scriveteci a ciao@unfoldinvites.com e li attiviamo secondo il vostro accordo."]),
          `Il vostro codice partner è ${code}: per ogni coppia che si iscrive con il vostro link ricevete un invito in più.`,
        ],
        cta: "Entrate in Unfold Pro",
        url: `${process.env.APP_ORIGIN ?? "https://unfoldinvites.com"}/pro`,
      }),
    );
  } catch {
    problems.push("l'email non è partita");
  }
  return { ...done(problems.length ? `Studio approvato, ma ${problems.join(" e ")}.` : "Studio approvato, email inviata."), ok: !problems.length };
}

export async function addStudioCredits(id: string, form: FormData): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  const { error } = await s.supabase.rpc("admin_add_credits", { p_studio: id, p_credits: Number(form.get("credits")) });
  return error ? failed("Numero non valido: il totale non può scendere sotto zero.") : done("Inviti aggiornati.");
}

export async function suspendStudio(id: string): Promise<AdminResult> {
  const s = await adminSession();
  if (!s) return DENIED;
  const { error } = await s.supabase.rpc("admin_suspend_studio", { p_studio: id });
  return error ? failed("Studio non sospeso.") : done("Studio sospeso: vede i matrimoni ma non li modifica.");
}
