import "server-only";
import type { InvitationContent } from "@unfold/templates";
import { keepUntil } from "@/lib/publish/rsvp";
import { publishStore } from "@/lib/publish/store";
import { createClient } from "@/lib/supabase/server";
import { codeHash, guestCoder } from "./links";
import { loadGuests } from "./server";

/**
 * Porta la lista invitati al Worker degli inviti (g/<invito>.json su R2): impronta di ogni link
 * personale, nome, persone e giorni. Alla pubblicazione e a ogni modifica della lista.
 */
export async function syncGuests(invitationId: string, content: InvitationContent): Promise<void> {
  const keep = keepUntil(content);
  if (!keep) return;
  const guests = await loadGuests(await createClient(), invitationId);
  const code = await guestCoder(invitationId);
  const list = Object.fromEntries(guests.map((g) => [codeHash(code(g.id)), { id: g.id, name: g.name, people: g.people, days: g.days }]));
  await (await publishStore()).put(`g/${invitationId}.json`, JSON.stringify({ deleteAfter: keep.deleteAfter, guests: list }), "application/json", false, keep.deleteAfter);
}
