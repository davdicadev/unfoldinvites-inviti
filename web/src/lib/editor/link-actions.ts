"use server";

import { createClient } from "@/lib/supabase/server";
import { isValidSlug, type SlugStatus } from "./slug";
import { UUID } from "./steps";

const STATUSES = new Set<SlugStatus>(["available", "current", "taken", "reserved", "invalid"]);

/** Disponibilità di alcuni indirizzi (al massimo 8). Gli altri inviti restano invisibili. */
export async function checkSlugs(id: string, slugs: string[]): Promise<Record<string, SlugStatus> | null> {
  if (!UUID.test(id) || !Array.isArray(slugs) || slugs.length === 0 || slugs.length > 8) return null;
  const list = slugs.map((s) => (typeof s === "string" ? s.slice(0, 80) : ""));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_slugs", { p_invitation: id, p_slugs: list });
  if (error || !data) return null;
  const out: Record<string, SlugStatus> = {};
  for (const row of data) {
    if (STATUSES.has(row.status as SlugStatus)) out[row.slug] = row.status as SlugStatus;
  }
  return out;
}

export type SlugSaveResult =
  | { ok: true; slug: string; updatedAt: string }
  | { ok: false; reason: "invalid" | "reserved" | "taken" | "published" | "conflict" | "notFound" | "error" };

/**
 * Salva l'indirizzo della bozza. Usa la stessa versione (updated_at) del salvataggio
 * automatico, così non si sovrascrive una modifica fatta in un'altra scheda.
 * Dopo la pubblicazione l'indirizzo si cambia dall'area sposi, con il redirect dal vecchio.
 */
export async function saveSlug(id: string, slug: string, expectedUpdatedAt: string): Promise<SlugSaveResult> {
  if (!UUID.test(id) || typeof expectedUpdatedAt !== "string") return { ok: false, reason: "notFound" };
  if (typeof slug !== "string" || !isValidSlug(slug)) return { ok: false, reason: "invalid" };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { ok: false, reason: "notFound" };

  const { data: inv } = await supabase.from("invitations").select("status, slug").eq("id", id).maybeSingle();
  if (!inv) return { ok: false, reason: "notFound" };
  if (inv.status !== "draft") return { ok: false, reason: "published" };

  const { data, error } = await supabase
    .from("invitations")
    .update({ slug })
    .eq("id", id)
    .eq("status", "draft")
    .eq("updated_at", expectedUpdatedAt)
    .select("slug, updated_at")
    .maybeSingle();
  if (error) {
    if (error.code === "23505") return { ok: false, reason: "taken" };
    if (error.message?.includes("slug_reserved")) return { ok: false, reason: "reserved" };
    if (error.code === "23514") return { ok: false, reason: "invalid" };
    console.error("[editor] indirizzo non salvato", error.code);
    return { ok: false, reason: "error" };
  }
  if (!data || !data.slug) return { ok: false, reason: "conflict" };
  return { ok: true, slug: data.slug, updatedAt: data.updated_at };
}
