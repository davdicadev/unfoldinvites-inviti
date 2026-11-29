/**
 * Lingue per cui il sito è predisposto (CLAUDE.md). Nell'MVP al pubblico è attivo solo
 * l'italiano: le altre si accendono con la variabile NEXT_PUBLIC_SITE_LOCALES
 * (es. "it,en") quando i testi sono pronti.
 */
export const ALL_LOCALES = ["it", "en", "es", "fr", "de", "pt", "nl", "ar"] as const;
export type Locale = (typeof ALL_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "it";

export const RTL_LOCALES: ReadonlySet<Locale> = new Set(["ar"]);

export function isLocale(value: string): value is Locale {
  return (ALL_LOCALES as readonly string[]).includes(value);
}

/** Legge l'elenco delle lingue attive; tiene sempre l'italiano e scarta i valori sconosciuti. */
export function parseSiteLocales(raw: string | undefined): Locale[] {
  const wanted = (raw ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(isLocale);
  return Array.from(new Set<Locale>([DEFAULT_LOCALE, ...wanted]));
}

export function textDirection(locale: Locale): "ltr" | "rtl" {
  return RTL_LOCALES.has(locale) ? "rtl" : "ltr";
}

/** Percorso con il prefisso di lingua, come lo vede il browser: "/area" per l'italiano, "/en/area" per l'inglese. */
export function localizedPath(path: string, locale: string): string {
  return locale === DEFAULT_LOCALE ? path : `/${locale}${path === "/" ? "" : path}`;
}

/** Il contrario: toglie il prefisso di lingua. */
export function stripLocale(path: string, locale: string): string {
  if (locale === DEFAULT_LOCALE) return path;
  const prefix = `/${locale}`;
  if (path === prefix) return "/";
  return path.startsWith(`${prefix}/`) ? path.slice(prefix.length) : path;
}
