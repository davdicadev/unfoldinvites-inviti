/**
 * Scelte sui cookie (decisione del 2 dicembre: banner con le scelte già ora).
 * Oggi il sito usa solo cookie tecnici: le categorie facoltative sono pronte per
 * strumenti futuri, che dovranno partire solo se consentiti (hasConsent).
 */
export const CONSENT_COOKIE = "unfold_consent";
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 182; // 6 mesi

export type Consent = { v: number; stats: boolean; marketing: boolean; at: string };
export type ConsentCategory = "stats" | "marketing";

export function parseConsent(raw: string | undefined | null): Consent | null {
  if (!raw) return null;
  try {
    const c = JSON.parse(decodeURIComponent(raw)) as Partial<Consent>;
    if (c.v !== CONSENT_VERSION || typeof c.stats !== "boolean" || typeof c.marketing !== "boolean" || typeof c.at !== "string") return null;
    return { v: c.v, stats: c.stats, marketing: c.marketing, at: c.at };
  } catch {
    return null;
  }
}

export function serializeConsent(c: Omit<Consent, "v" | "at">, now = new Date()): string {
  return encodeURIComponent(JSON.stringify({ v: CONSENT_VERSION, stats: c.stats, marketing: c.marketing, at: now.toISOString() }));
}

export function hasConsent(c: Consent | null, category: ConsentCategory): boolean {
  return !!c && c[category] === true;
}
