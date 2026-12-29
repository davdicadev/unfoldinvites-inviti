import type { NoticeTarget } from "@/lib/invitations/notice";
import type { PublishStore } from "./store";

/** Dopo la scadenza pagine e foto restano ancora un mese, poi il Worker degli inviti le cancella. */
const GRACE_DAYS = 30;
const DAY = 86_400_000;
const date = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Giorno del promemoria (un mese prima della scadenza) e giorno dopo il quale cancellare i file. */
export function expiryDays(expiresAt: string): { remind: string; purge: string } {
  const end = Date.parse(expiresAt);
  return { remind: date(end - 30 * DAY), purge: date(end + GRACE_DAYS * DAY) };
}

/** Le foto da cancellare a scadenza passata (x/): le legge solo il Worker. */
export async function writeCleanup(store: PublishStore, invitationId: string, photos: string[], expiresAt: string | null) {
  const key = `x/${invitationId}.json`;
  if (!expiresAt) return store.remove([key]);
  await store.put(key, JSON.stringify({ photos: photos.map((p) => `p/${p}`) }), "application/json", false, expiryDays(expiresAt).purge);
}

/** Il promemoria "tra un mese l'invito va offline" (e/). Arriva anche con gli avvisi delle risposte spenti. */
export async function writeReminder(store: PublishStore, invitationId: string, to: NoticeTarget[], expiresAt: string | null, now = Date.now()) {
  const key = `e/${invitationId}.json`;
  if (!expiresAt || !to.length || expiryDays(expiresAt).remind <= date(now)) return store.remove([key]);
  await store.put(key, JSON.stringify({ to, expiresAt }), "application/json", false, expiryDays(expiresAt).remind);
}
