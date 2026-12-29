"use server";

import { getLocale } from "next-intl/server";
import { ownInvitation } from "@/lib/guests/server";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { addToBrevoList } from "./brevo";
import { registerCode } from "./gift-link";
import { REVIEW_MAX, REVIEW_MIN } from "./review-rules";

/** "Non ce l'ho": gli sposi entrano in lista d'attesa con l'email dell'accesso. */
export async function joinWaitlist(id: string, consent: boolean): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  const inv = await ownInvitation(id);
  if (!user?.email || !inv || consent !== true) return { ok: false };
  const c = inv.content as { couple?: { partner1?: string }; days?: Array<{ date?: string }> };
  const supabase = await createClient();
  const { data: row } = await supabase.from("invitations").select("event_date").eq("id", id).maybeSingle();
  const [year, month] = (row?.event_date ?? "").split("-").map(Number);
  const name = c.couple?.partner1?.trim() ?? "";
  const locale = await getLocale();
  const { data: code, error } = await supabase.rpc("join_waitlist", { p_name: name, p_month: (month || null) as number, p_year: (year || null) as number, p_locale: locale, p_consent: true });
  if (error || !code) {
    console.error("Lista d'attesa: iscrizione non riuscita", error?.code);
    return { ok: false };
  }
  await registerCode(code);
  try {
    await addToBrevoList({ email: user.email, name, month: month || null, year: year || null, locale, code });
  } catch (e) {
    // L'iscrizione è già nel database della piattaforma: non si perde.
    console.error("Lista d'attesa: Brevo non aggiornato", e instanceof Error ? e.message : "");
  }
  return { ok: true };
}

/** Parere scritto, con consenso esplicito. Si usa solo dopo l'approvazione dell'admin. */
export async function sendReview(id: string, rawBody: string, consent: boolean): Promise<{ ok: boolean }> {
  const body = rawBody.trim();
  if (consent !== true || body.length < REVIEW_MIN || body.length > REVIEW_MAX || !(await ownInvitation(id))) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("reviews").insert({ invitation_id: id, kind: "text", body, gifted_disclosure: true, consent_publish: true });
  // 23505: parere già mandato (per esempio da un'altra scheda).
  if (error && error.code !== "23505") console.error("Parere non salvato", error.code);
  return { ok: !error || error.code === "23505" };
}
