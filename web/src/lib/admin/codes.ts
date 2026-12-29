import "server-only";
import type { createClient } from "@/lib/supabase/server";

export type CodeFilter = "" | "liberi" | "usati" | "scaduti" | "revocati";
export const CODE_FILTERS: CodeFilter[] = ["", "liberi", "usati", "scaduti", "revocati"];

export function codeState(c: { used_at: string | null; revoked_at: string | null; expires_at: string }): Exclude<CodeFilter, ""> {
  if (c.used_at) return "usati";
  if (c.revoked_at) return "revocati";
  return Date.parse(c.expires_at) <= Date.now() ? "scaduti" : "liberi";
}

export async function listCodes(supabase: Awaited<ReturnType<typeof createClient>>, filter: CodeFilter, search: string, from: number, size: number) {
  let q = supabase.from("gift_codes").select("id, code, tier, source, note, expires_at, revoked_at, used_at, created_at, invitations(published_slug, slug)", { count: "exact" });
  const now = new Date().toISOString();
  if (filter === "usati") q = q.not("used_at", "is", null);
  if (filter === "revocati") q = q.not("revoked_at", "is", null);
  if (filter === "scaduti") q = q.is("used_at", null).is("revoked_at", null).lte("expires_at", now);
  if (filter === "liberi") q = q.is("used_at", null).is("revoked_at", null).gt("expires_at", now);
  // Solo lettere, cifre, spazi e trattini: il testo finisce in un filtro PostgREST.
  const clean = search.replace(/[^\p{L}\p{N} -]/gu, "").trim();
  if (clean) q = q.or(`code.ilike.%${clean}%,note.ilike.%${clean}%`);
  const { data, count, error } = await q.order("created_at", { ascending: false }).order("id").range(from, from + size - 1);
  if (error) throw new Error(`Codici non disponibili: ${error.message}`);
  return { rows: data, total: count ?? 0 };
}
