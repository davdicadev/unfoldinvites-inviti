"use server";

import { revalidatePath } from "next/cache";
import { UUID } from "@/lib/editor/steps";
import { cleanGuest, DAY_KEYS, type GuestInput } from "./rules";
import { loadGuests, ownInvitation, rsvpDb } from "./server";
import { syncGuests } from "./sync";

export type GuestResult = { ok: true } | { ok: false; reason: "invalid" | "limit" | "failed" };
const failed: GuestResult = { ok: false, reason: "failed" };
const REPLY = /^[0-9a-f]{32}$/;

function refreshPages(id: string) {
  revalidatePath(`/app/inviti/${id}/ospiti`);
  revalidatePath(`/pro/matrimoni/${id}`, "layout");
}

async function refresh(inv: NonNullable<Awaited<ReturnType<typeof ownInvitation>>>): Promise<GuestResult> {
  refreshPages(inv.id);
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
  const inv = await ownInvitation(invitationId, true);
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
  const inv = UUID.test(guestId) ? await ownInvitation(invitationId, true) : null;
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
  const inv = REPLY.test(replyId) && UUID.test(guestId) ? await ownInvitation(invitationId, true) : null;
  if (!inv || inv.tier !== "complete") return failed;
  const { data } = await inv.supabase.from("guests").select("id").eq("id", guestId).eq("invitation_id", inv.id).maybeSingle();
  if (!data) return failed;
  const db = await rsvpDb();
  if (await db.prepare("SELECT id FROM rsvp_responses WHERE invitation_id = ? AND guest_id = ?").bind(inv.id, guestId).first()) return failed;
  await db.prepare("UPDATE rsvp_responses SET guest_id = ? WHERE id = ? AND invitation_id = ?").bind(guestId, replyId, inv.id).run();
  refreshPages(inv.id);
  return { ok: true };
}

/** Cancella una risposta (doppia o di prova). */
export async function deleteReply(invitationId: string, replyId: string): Promise<GuestResult> {
  const inv = REPLY.test(replyId) ? await ownInvitation(invitationId, true) : null;
  if (!inv) return failed;
  await (await rsvpDb()).prepare("DELETE FROM rsvp_responses WHERE id = ? AND invitation_id = ?").bind(replyId, inv.id).run();
  refreshPages(inv.id);
  return { ok: true };
}

export type ImportResult = { ok: true; added: number; skipped: number } | { ok: false; reason: "invalid" | "limit" | "failed" };
const IMPORT_MAX = 500;

/** Nuclei letti da un file nel browser: ogni riga si ricontrolla qui. Chi c'è già (stesso nome) si salta. */
export async function importGuests(invitationId: string, rows: GuestInput[]): Promise<ImportResult> {
  if (!Array.isArray(rows) || !rows.length || rows.length > IMPORT_MAX) return { ok: false, reason: "invalid" };
  const inv = await ownInvitation(invitationId, true);
  if (!inv || inv.tier !== "complete") return { ok: false, reason: "failed" };
  const clean = rows.map(cleanGuest);
  if (clean.some((g) => !g)) return { ok: false, reason: "invalid" };
  const key = (name: string) => name.toLocaleLowerCase("it");
  const seen = new Set((await loadGuests(inv.supabase, inv.id)).map((g) => key(g.name)));
  const fresh = clean.filter((g) => !seen.has(key(g!.name)) && seen.add(key(g!.name))) as GuestInput[];
  if (fresh.length) {
    const { error } = await inv.supabase
      .from("guests")
      .insert(fresh.map((g) => ({ invitation_id: inv.id, household_name: g.name, people_count: g.people, invited_days: g.days.map((d) => DAY_KEYS.indexOf(d)), table_label: g.table || null })));
    if (error) return { ok: false, reason: error.message.includes("guests_limit") ? "limit" : "failed" };
  }
  const synced = await refresh(inv);
  return synced.ok ? { ok: true, added: fresh.length, skipped: rows.length - fresh.length } : { ok: false, reason: "failed" };
}
