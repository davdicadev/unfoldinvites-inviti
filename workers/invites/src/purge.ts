// Pulizia notturna: gli inviti scaduti perdono invito e foto e restano solo con la
// pagina di chiusura (nomi, data, ringraziamento). I dati personali non restano su R2.

import type { Env, SiteMeta } from "./index";
import { deleteAllResponses, purgeRate } from "./rsvp";

export async function purgeExpired(env: Env, now = Date.now()): Promise<number> {
  let purged = 0;
  let cursor: string | undefined;
  do {
    const list = await env.SITES.list({ prefix: "sites/", cursor, delimiter: "/" });
    for (const prefix of list.delimitedPrefixes) {
      const obj = await env.SITES.get(`${prefix}meta.json`);
      if (!obj) continue;
      let meta = (await obj.json()) as SiteMeta;
      // Risposte degli ospiti: si cancellano 90 giorni dopo l'ultimo giorno di festa.
      if (meta.rsvp && !meta.rsvpPurged && Date.parse(meta.rsvp.deleteAfter) <= now) {
        await deleteAllResponses(env, meta.id);
        meta = { ...meta, rsvpPurged: true };
        await env.SITES.put(`${prefix}meta.json`, JSON.stringify(meta), { httpMetadata: { contentType: "application/json" } });
      }
      if (meta.purged || Date.parse(meta.expiresAt) > now) continue;
      const keys: string[] = [`${prefix}index.html`, ...["it", "en", "es", "fr", "de", "pt", "nl", "ar"].map((l) => `${prefix}index.${l}.html`)];
      let c: string | undefined;
      do {
        const media = await env.SITES.list({ prefix: `${prefix}media/`, cursor: c });
        keys.push(...media.objects.map((o) => o.key));
        c = media.truncated ? media.cursor : undefined;
      } while (c);
      await env.SITES.delete(keys);
      await env.SITES.put(`${prefix}meta.json`, JSON.stringify({ ...meta, purged: true, pin: null }), { httpMetadata: { contentType: "application/json" } });
      purged++;
    }
    cursor = list.truncated ? list.cursor : undefined;
  } while (cursor);
  await purgeRate(env);
  return purged;
}
