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

/** Proposte dai nomi della coppia e dall'anno del giorno principale, nell'ordine. */
export function suggestSlugs(partner1: string, partner2: string, mainDate?: string | null): string[] {
  const a = slugify(partner1);
  const b = slugify(partner2);
  if (!a || !b) return [];
  const year = /^\d{4}/.exec(mainDate ?? "")?.[0];
  const list = [`${a}-e-${b}`, `${b}-e-${a}`, `${a}${b}`];
  if (year) list.push(`${a}-e-${b}-${year}`, `${b}-e-${a}-${year}`);
  list.push(`sposi-${a}-${b}`);
  return [...new Set(list.map((s) => s.slice(0, SLUG_MAX).replace(/-+$/, "")))].filter(isValidSlug);
}
