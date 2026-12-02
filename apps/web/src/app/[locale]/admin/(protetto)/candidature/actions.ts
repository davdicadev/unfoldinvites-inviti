"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getCurrentUser, isStaff } from "@/lib/auth/session";
import { applicationApprovedEmail, sendEmail } from "@/lib/email";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ReviewResult = { ok: true; emailSent: boolean } | { ok: false; reason: "notFound" | "alreadyReviewed" | "error" };

async function staffOnly() {
  const user = await getCurrentUser();
  return !!user && isStaff(user.role) && user.aal === "aal2";
}

/** Indirizzo del sito per i link nelle email (dal dominio della richiesta). */
async function siteUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "unfoldinvites.com";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function sendCodes(id: string, mail: { email: string; names: string; invitationCode: string; stdCode: string }): Promise<boolean> {
  try {
    const m = applicationApprovedEmail({ names: mail.names, invitationCode: mail.invitationCode, stdCode: mail.stdCode, siteUrl: await siteUrl() });
    await sendEmail({ ...m, to: mail.email });
    const supabase = await createClient();
    await supabase.rpc("mark_application_email_sent", { p_id: id });
    return true;
  } catch (e) {
    console.error("[candidature] email", e);
    return false;
  }
}

/** Approva: due codici (invito e Save the Date) e l'email alla coppia. */
export async function approveApplication(id: string): Promise<ReviewResult> {
  if (!UUID.test(id) || !(await staffOnly())) return { ok: false, reason: "error" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("approve_application", { p_id: id });
  const r = data as { ok: boolean; reason?: string; email: string; names: string; invitationCode: string; stdCode: string } | null;
  if (error || !r) return { ok: false, reason: "error" };
  if (!r.ok) return { ok: false, reason: (r.reason as "notFound" | "alreadyReviewed") ?? "error" };
  const emailSent = await sendCodes(id, r);
  revalidatePath("/admin", "layout");
  return { ok: true, emailSent };
}

/** Rimanda l'email con i codici (per esempio se il primo invio non è riuscito). */
export async function resendCodes(id: string): Promise<boolean> {
  if (!UUID.test(id) || !(await staffOnly())) return false;
  const supabase = await createClient();
  const { data: app } = await supabase.from("applications").select("email, names, invitation_code, std_code, status").eq("id", id).maybeSingle();
  if (!app || app.status !== "approved" || !app.invitation_code || !app.std_code) return false;
  const ok = await sendCodes(id, { email: app.email, names: app.names, invitationCode: app.invitation_code, stdCode: app.std_code });
  revalidatePath("/admin/candidature");
  return ok;
}

export async function rejectApplication(id: string): Promise<boolean> {
  if (!UUID.test(id) || !(await staffOnly())) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("reject_application", { p_id: id });
  revalidatePath("/admin", "layout");
  return data === true;
}
