import "server-only";
import type { Locale } from "@/i18n/config";
import { publishStore } from "@/lib/publish/store";

/** A chi scrivere quando arrivano nuove risposte: lo legge solo il Worker degli inviti (workers/inviti/src/notify.js). */
export async function writeNotice(invitationId: string, target: { email: string; lang: Locale } | null): Promise<void> {
  const origin = process.env.APP_ORIGIN ?? "https://unfoldinvites.com";
  const body = target ? { ...target, url: `${origin}/app/inviti/${invitationId}/ospiti` } : { off: true };
  await (await publishStore()).put(`n/${invitationId}.json`, JSON.stringify(body), "application/json");
}
