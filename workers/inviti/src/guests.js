// Lista invitati: ogni nucleo apre l'invito dal suo link personale, /<slug>?i=<codice>.
// g/<invito>.json su R2 lo scrive l'app (web/src/lib/guests/sync.ts):
//   { deleteAfter, guests: { "<sha256 del codice>": { id, name, people, days: ["main", …] } } }
// Il codice in chiaro non è salvato da nessuna parte: qui se ne confronta l'impronta.

const CODE = /^[a-z2-7]{16}$/;
const enc = new TextEncoder();

export const sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Posizione di ogni giorno attorno al grande giorno: 1 giorno, 2 (la vigilia) o 3 (anche il giorno dopo). */
export function positions(count) {
  return count === 1 ? ["main"] : count === 2 ? ["before", "main"] : ["before", "main", "after"];
}

/** Identificativi dei giorni a cui il nucleo è invitato; se non ne resta nessuno, il grande giorno. */
export function guestDays(guest, dayIds) {
  const pos = positions(dayIds.length);
  const ids = dayIds.filter((_, i) => guest.days.includes(pos[i]));
  return ids.length ? ids : [dayIds[pos.indexOf("main")]];
}

/** Il nucleo di un codice, o null se il codice non esiste (o non è più nella lista). */
export async function findGuest(code, readList) {
  if (typeof code !== "string" || !CODE.test(code)) return null;
  const list = await readList();
  const hash = await sha256(code);
  if (!list?.guests || !Object.hasOwn(list.guests, hash)) return null;
  const g = list.guests[hash];
  if (typeof g?.id !== "string" || typeof g.name !== "string" || !Array.isArray(g.days) || !Number.isInteger(g.people)) return null;
  return { ...g, deleteAfter: list.deleteAfter };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Conta un'apertura. Solo le pagine aperte davvero in un browser: le anteprime delle chat non contano. */
export async function countOpen(env, invitation, guestId, deleteAfter) {
  if (!env.RSVP || !DATE.test(deleteAfter ?? "")) return;
  try {
    await env.RSVP.prepare(
      "INSERT INTO invite_opens (invitation_id, guest_id, count, last_at, delete_after) VALUES (?, ?, 1, ?, ?) ON CONFLICT(invitation_id, guest_id) DO UPDATE SET count = count + 1, last_at = excluded.last_at, delete_after = excluded.delete_after",
    ).bind(invitation, guestId ?? "", new Date().toISOString(), deleteAfter).run();
  } catch (e) {
    console.error("Apertura non contata", e?.message);
  }
}
