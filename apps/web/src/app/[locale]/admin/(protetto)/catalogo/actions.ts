"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

async function adminOnly() {
  const user = await getCurrentUser();
  return !!user && user.role === "admin" && user.aal === "aal2";
}

const done = () => { revalidatePath("/admin/catalogo"); revalidatePath("/catalogo"); return true; };

/** Mostra o nasconde un template nel catalogo. */
export async function setTemplateVisible(id: string, visible: boolean): Promise<boolean> {
  if (!(await adminOnly()) || !/^[a-z0-9-]{2,40}$/.test(id)) return false;
  const supabase = await createClient();
  const { error } = await supabase.from("templates").update({ is_visible: visible }).eq("id", id);
  return !error && done();
}

/** Sposta un template di un posto, dentro lo stesso prodotto. */
export async function moveTemplate(id: string, dir: -1 | 1): Promise<boolean> {
  if (!(await adminOnly())) return false;
  const supabase = await createClient();
  const { data: rows } = await supabase.from("templates").select("id, product, sort_order").order("sort_order").order("id");
  const me = rows?.find((r) => r.id === id);
  if (!rows || !me) return false;
  const same = rows.filter((r) => r.product === me.product);
  const i = same.findIndex((r) => r.id === id);
  const other = same[i + dir];
  if (!other) return false;
  // Ordine ricalcolato per tutto il prodotto, così non restano pari merito.
  const order = same.map((r) => r.id);
  [order[i], order[i + dir]] = [order[i + dir], order[i]];
  const base = Math.min(...same.map((r) => r.sort_order));
  for (const [n, tid] of order.entries()) {
    const { error } = await supabase.from("templates").update({ sort_order: base + n }).eq("id", tid);
    if (error) return false;
  }
  return done();
}

const FILE = /^[a-z0-9][a-z0-9._-]{0,70}\.mp3$/;

/** Nome del file nella libreria: dal titolo, senza accenti, unico. */
function fileName(title: string): string {
  const base = title.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "brano";
  return `${base}-${Date.now().toString(36)}.mp3`;
}

/** Primo passo del caricamento: un indirizzo firmato dove il browser manda il file. */
export async function musicUploadUrl(title: string): Promise<{ path: string; url: string } | null> {
  if (!(await adminOnly())) return null;
  const path = fileName(title);
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("music").createSignedUploadUrl(path);
  if (error || !data) return null;
  return { path, url: data.signedUrl };
}

const trackSchema = z.object({
  path: z.string().regex(FILE),
  title: z.string().trim().min(1).max(80),
  mood: z.string().trim().min(1).max(40),
  duration: z.number().int().min(10).max(900),
  minTier: z.enum(["essential", "complete"]),
});

/** Secondo passo: il brano entra nella libreria (il file deve esserci davvero). */
export async function addTrack(input: z.infer<typeof trackSchema>): Promise<boolean> {
  if (!(await adminOnly())) return false;
  const p = trackSchema.safeParse(input);
  if (!p.success) return false;
  const supabase = await createClient();
  const { data: files } = await supabase.storage.from("music").list("", { search: p.data.path });
  if (!files?.some((f) => f.name === p.data.path)) return false;
  const { data: last } = await supabase.from("music_tracks").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("music_tracks").insert({
    title: p.data.title, mood: p.data.mood, storage_path: p.data.path, duration_seconds: p.data.duration,
    min_tier: p.data.minTier, sort_order: (last?.sort_order ?? 0) + 1,
  });
  return !error && done();
}

export async function updateTrack(id: string, patch: { is_active?: boolean; min_tier?: "essential" | "complete" }): Promise<boolean> {
  if (!(await adminOnly()) || !z.uuid().safeParse(id).success) return false;
  const clean: { is_active?: boolean; min_tier?: "essential" | "complete" } = {};
  if (typeof patch.is_active === "boolean") clean.is_active = patch.is_active;
  if (patch.min_tier === "essential" || patch.min_tier === "complete") clean.min_tier = patch.min_tier;
  const supabase = await createClient();
  const { error } = await supabase.from("music_tracks").update(clean).eq("id", id);
  return !error && done();
}
