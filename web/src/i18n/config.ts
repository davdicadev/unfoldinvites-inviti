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

/**
 * Prima visita, senza scelta salvata (decisione del 28/12/2026): browser in italiano → italiano,
 * in un'altra lingua → inglese. Senza Accept-Language (per esempio i motori di ricerca) resta
 * l'italiano. Vale la lingua che il browser preferisce di più (q più alto).
 */
export function browserLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage?.trim()) return defaultLocale;
  let best: { tag: string; q: number } | null = null;
  for (const part of acceptLanguage.split(",").slice(0, 20)) {
    const [rawTag, ...params] = part.trim().split(";");
    const tag = rawTag.trim().toLowerCase();
    if (!tag) continue;
    const qParam = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
    const q = qParam ? Number(qParam.slice(2)) : 1;
    if (!Number.isFinite(q) || q <= 0) continue;
    if (!best || q > best.q) best = { tag, q };
  }
  if (!best || best.tag === "*") return defaultLocale;
  return best.tag.split("-")[0] === "it" ? "it" : "en";
}
