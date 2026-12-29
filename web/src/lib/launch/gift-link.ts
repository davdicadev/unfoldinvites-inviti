import "server-only";
import type { Locale } from "@/i18n/config";
import { cloudflareEnv } from "@/lib/publish/store";
import { SITE_URL } from "@/lib/site/urls";
import type { createClient } from "@/lib/supabase/server";

type Kv = { get(key: string): Promise<string | null>; put(key: string, value: string): Promise<void> };
export type GiftLink = { url: string; friends: number; waitlisted: boolean };

/** Link regalo: porta alla landing, che registra chi ha invitato chi (`?ref=`). */
export async function myGiftLink(supabase: Awaited<ReturnType<typeof createClient>>, locale: Locale): Promise<GiftLink | null> {
  const { data, error } = await supabase.rpc("my_gift_link");
  const row = data?.[0];
  if (error || !row) {
    console.error("Link regalo non disponibile", error?.code);
    return null;
  }
  await registerCode(row.code);
  return { url: `${SITE_URL}/${locale === "en" ? "en/" : ""}?ref=${row.code}`, friends: row.friends, waitlisted: row.waitlisted };
}

/**
 * Il Worker della landing accetta solo i codici che trova nel suo KV. In produzione l'app ha lo
 * stesso KV (binding WAITLIST_KV) e ci scrive i codici nati qui; quelli già presenti non si toccano.
 */
export async function registerCode(code: string): Promise<void> {
  const kv = ((await cloudflareEnv()) as { WAITLIST_KV?: Kv } | null)?.WAITLIST_KV;
  if (!kv) return;
  try {
    if ((await kv.get(`code:${code}`)) === null) await kv.put(`code:${code}`, "app");
  } catch {
    console.error("Codice regalo non registrato per la landing");
  }
}
