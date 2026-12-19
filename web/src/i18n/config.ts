/** Lingue attive nella piattaforma (predisposte: es, fr, de, pt, nl, ar). */
export const locales = ["it", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "it";

/** Cookie che ricorda la lingua scelta con ?lang= o con il selettore IT · EN. */
export const LOCALE_COOKIE = "NEXT_LOCALE";
/** Header impostato dal proxy quando la richiesta porta ?lang=. */
export const LOCALE_HEADER = "x-unfold-locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
