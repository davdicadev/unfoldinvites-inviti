/** Regole di Unfold Pro usate da server e browser. */

export type WeddingState = "draft" | "review" | "approved" | "online" | "done";

/** A che punto è un matrimonio (WP-Studio, WP-Matrimonio). `today`: AAAA-MM-GG. */
export function weddingState(w: { date: string | null; online: boolean; sentAt: string | null; approvedAt: string | null }, today: string): WeddingState {
  if (w.date && w.date < today) return "done";
  if (w.online) return "online";
  if (w.approvedAt) return "approved";
  return w.sentAt ? "review" : "draft";
}

export const WEDDINGS_PER_YEAR = ["1-10", "11-30", "30+"] as const;
export const STUDIO_NAME_MAX = 120;
export const ZONE_MAX = 120;
export const SIGNATURE_MAX = 80;
export const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

/** Sito dello studio: solo https. "atelier.it" → "https://atelier.it". Stringa vuota: nessun sito; null: non valido. */
export function cleanWebsite(raw: string): string | null {
  const v = raw.trim();
  if (!v) return "";
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) && !/^[^/]+\.[a-z]+:\d/i.test(v) ? v : `https://${v}`);
    if (url.protocol === "http:") url.protocol = "https:";
    if (url.protocol !== "https:" || !url.hostname.includes(".") || url.username || url.href.length > 200) return null;
    return url.href.replace(/["'<>]/g, encodeURIComponent);
  } catch {
    return null;
  }
}

export const initials = (name: string) =>
  name.split(/\s+/).filter((w) => /^[\p{L}\d]/u.test(w) && !/^(e|and|di|del|della)$/i.test(w)).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
