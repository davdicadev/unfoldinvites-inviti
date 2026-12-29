// Indirizzo dell'invito: unfoldinvites.com/<slug>. Stesse regole del database
// (migrazione 20261219104100_slugs.sql): minuscole, cifre e trattini, 3–60 caratteri,
// niente trattino all'inizio, alla fine o doppio.

export const SLUG_MIN = 3;
export const SLUG_MAX = 60;
export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/;
export const PUBLIC_HOST = "unfoldinvites.com";

export type SlugStatus = "available" | "current" | "taken" | "reserved" | "invalid";

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug) && !slug.includes("--");
}

/** Lettere accentate e simboli comuni in caratteri da indirizzo. */
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/[æ]/g, "ae")
    .replace(/[œ]/g, "oe")
    .replace(/[ø]/g, "o")
    .replace(/[ł]/g, "l")
    .replace(/&/g, " e ");
}

/**
 * Mentre si scrive: minuscole, spazi e simboli diventano trattini, al massimo uno di fila.
 * Il trattino finale resta, così si può continuare a scrivere ("giulia-").
 */
export function typingSlug(text: string): string {
  return plain(text)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, SLUG_MAX);
}

/** Versione definitiva: come typingSlug, senza trattini ai bordi. */
export function slugify(text: string): string {
  return typingSlug(text).replace(/-+$/, "");
}

/** Per Save the Date e Pop-Up: l'indirizzo dell'invito resta libero per l'invito. */
export function suggestExtraSlugs(product: string, partner1: string, partner2: string, mainDate?: string | null): string[] {
  const prefix = product === "save_the_date_popup" ? "pop-up" : "save-the-date";
  return suggestSlugs(partner1, partner2, mainDate).map((s) => `${prefix}-${s}`.slice(0, SLUG_MAX).replace(/-+$/, ""));
}

/** Proposte dai nomi della coppia e dall'anno del giorno principale, nell'ordine. */
export function suggestSlugs(partner1: string, partner2: string, mainDate?: string | null): string[] {
  const a = slugify(partner1);
  const b = slugify(partner2);
  if (!a || !b) return [];
  const date = /^(\d{4})-(\d{2})-(\d{2})/.exec(mainDate ?? "");
  const list = [`${a}-e-${b}`, `${b}-e-${a}`, `${a}${b}`];
  if (date) list.push(`${a}-e-${b}-${date[1]}`, `${b}-e-${a}-${date[1]}`);
  list.push(`sposi-${a}-${b}`);
  // Nomi frequenti: se i primi sono già presi, restano giorno e mese e qualche numero.
  if (date) list.push(`${a}-e-${b}-${date[3]}${date[2]}`, `${a}-e-${b}-${date[3]}-${date[2]}-${date[1]}`);
  for (const n of [2, 3, 4]) list.push(`${a}-e-${b}-${n}`);
  return [...new Set(list.map((s) => s.slice(0, SLUG_MAX).replace(/-+$/, "")))].filter(isValidSlug);
}
