"use server";

import { revalidatePath } from "next/cache";
import { UUID } from "@/lib/editor/steps";
import { cleanGuest, DAY_KEYS, type GuestInput } from "./rules";
import { ownInvitation, rsvpDb } from "./server";
import { syncGuests } from "./sync";

export type GuestResult = { ok: true } | { ok: false; reason: "invalid" | "limit" | "failed" };
const failed: GuestResult = { ok: false, reason: "failed" };
const REPLY = /^[0-9a-f]{32}$/;

async function refresh(inv: NonNullable<Awaited<ReturnType<typeof ownInvitation>>>): Promise<GuestResult> {
  revalidatePath(`/app/inviti/${inv.id}/ospiti`);
  // Prima della pubblicazione non c'è ancora niente da aggiornare: lo fa "Pubblica".
  if (!inv.published_slug) return { ok: true };
  try {
    await syncGuests(inv.id, inv.content);
    return { ok: true };
  } catch (e) {
    console.error("Lista invitati non aggiornata", inv.id, e instanceof Error ? e.message : e);
    return failed;
  }
}

/** Aggiunge un nucleo, o lo modifica se c'è l'id. */
export async function saveGuest(invitationId: string, guestId: string | null, input: GuestInput): Promise<GuestResult> {
  const g = cleanGuest(input);
  if (!g || (guestId !== null && !UUID.test(guestId))) return { ok: false, reason: "invalid" };
  const inv = await ownInvitation(invitationId);
  if (!inv || inv.tier !== "complete") return failed;
  const row = { household_name: g.name, people_count: g.people, invited_days: g.days.map((d) => DAY_KEYS.indexOf(d)), table_label: g.table || null };
  const { data, error } = guestId
    ? await inv.supabase.from("guests").update(row).eq("id", guestId).eq("invitation_id", inv.id).select("id")
    : await inv.supabase.from("guests").insert({ ...row, invitation_id: inv.id }).select("id");
  if (error?.message.includes("guests_limit")) return { ok: false, reason: "limit" };
  if (error || !data?.length) return failed;
  return refresh(inv);
}

/** Toglie un nucleo: il suo link smette di funzionare; la risposta, se c'è, resta come risposta libera. */
export async function deleteGuest(invitationId: string, guestId: string): Promise<GuestResult> {
  const inv = UUID.test(guestId) ? await ownInvitation(invitationId) : null;
  if (!inv) return failed;
  const { error } = await inv.supabase.from("guests").delete().eq("id", guestId).eq("invitation_id", inv.id);
  if (error) return failed;
  const db = await rsvpDb();
  await db.prepare("UPDATE rsvp_responses SET guest_id = NULL WHERE invitation_id = ? AND guest_id = ?").bind(inv.id, guestId).run();
  await db.prepare("DELETE FROM invite_opens WHERE invitation_id = ? AND guest_id = ?").bind(inv.id, guestId).run();
  return refresh(inv);
}

/** Abbina una risposta libera a un nucleo della lista che non ha ancora risposto. */
export async function matchReply(invitationId: string, replyId: string, guestId: string): Promise<GuestResult> {
  const inv = REPLY.test(replyId) && UUID.test(guestId) ? await ownInvitation(invitationId) : null;
  if (!inv) return failed;
  const { data } = await inv.supabase.from("guests").select("id").eq("id", guestId).eq("invitation_id", inv.id).maybeSingle();
  if (!data) return failed;
  const db = await rsvpDb();
  if (await db.prepare("SELECT id FROM rsvp_responses WHERE invitation_id = ? AND guest_id = ?").bind(inv.id, guestId).first()) return failed;
  await db.prepare("UPDATE rsvp_responses SET guest_id = ? WHERE id = ? AND invitation_id = ?").bind(guestId, replyId, inv.id).run();
  revalidatePath(`/app/inviti/${inv.id}/ospiti`);
  return { ok: true };
}

/** Cancella una risposta (doppia o di prova). */
export async function deleteReply(invitationId: string, replyId: string): Promise<GuestResult> {
  const inv = REPLY.test(replyId) ? await ownInvitation(invitationId) : null;
  if (!inv) return failed;
  await (await rsvpDb()).prepare("DELETE FROM rsvp_responses WHERE id = ? AND invitation_id = ?").bind(replyId, inv.id).run();
  revalidatePath(`/app/inviti/${inv.id}/ospiti`);
  return { ok: true };
}
