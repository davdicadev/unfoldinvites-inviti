import "server-only";
import type { Locale } from "@/i18n/config";
import { publishStore } from "@/lib/publish/store";
import type { InvitationContext } from "./context";

export type NoticeTarget = { email: string; lang: Locale; url: string; /** Nomi degli sposi: chi riceve è uno studio con più matrimoni. */ names?: string };

/** A chi scrivere quando arrivano nuove risposte: lo legge solo il Worker degli inviti (workers/inviti/src/notify.js). */
export async function writeNotice(invitationId: string, targets: NoticeTarget[]): Promise<void> {
  await (await publishStore()).put(`n/${invitationId}.json`, JSON.stringify(targets.length ? { to: targets } : { off: true }), "application/json");
}

/** Gli sposi per i loro inviti; per quelli di uno studio lo studio e, se le risposte sono condivise, gli sposi. */
export function noticeTargets(id: string, ctx: InvitationContext, user: { email: string | null }, lang: Locale, names: string): NoticeTarget[] {
  if (!ctx.notify) return [];
  const origin = process.env.APP_ORIGIN ?? "https://unfoldinvites.com";
  const couple = `${origin}/app/inviti/${id}/ospiti`;
  if (!ctx.studio) return user.email ? [{ email: user.email, lang, url: couple }] : [];
  return [
    { email: ctx.studio.email, lang, url: `${origin}/pro/matrimoni/${id}/ospiti`, names },
    ...(ctx.repliesTo === "both" && ctx.couple ? [{ email: ctx.couple, lang: "it" as const, url: couple }] : []),
  ];
}

/** A chi ricordare che l'invito sta per andare offline: chi può scaricarne la copia. */
export function expiryTargets(id: string, ctx: InvitationContext, email: string | null, lang: Locale, names: string): NoticeTarget[] {
  const to = ctx.studio?.email ?? email;
  return to ? [{ email: to, lang, url: `${process.env.APP_ORIGIN ?? "https://unfoldinvites.com"}/app/inviti/${id}/scarica`, names }] : [];
}

export function coupleNames(content: unknown): string {
  const c = (content as { couple?: { partner1?: string; partner2?: string } } | null)?.couple;
  return [c?.partner1, c?.partner2].filter(Boolean).join(" & ") || "Unfold";
}
