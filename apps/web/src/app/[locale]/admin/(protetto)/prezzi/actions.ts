"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { zonedIso } from "@unfold/templates/client";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type PriceState = { ok?: boolean; error?: "invalid" | "generic" } | undefined;

/** "59", "59,90", "59.9" → 5900, 5990, 5990 */
function toCents(v: string): number | null {
  const s = v.trim().replace(",", ".");
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

/** "2027-03-31" → inizio o fine di quel giorno, ora italiana (con l'ora legale giusta). */
function dayBoundary(d: string, end: boolean): string {
  return new Date(zonedIso(d, end ? "23:59" : "00:00", "Europe/Rome")).toISOString();
}

const schema = z.object({
  id: z.string().regex(/^[a-z_]+(:[a-z]+)?$/),
  list: z.string(),
  sale: z.string().optional(),
  label: z.string().trim().max(40).optional(),
  starts: z.union([z.literal(""), z.iso.date()]).optional(),
  ends: z.union([z.literal(""), z.iso.date()]).optional(),
  complete: z.string().optional(),
});

export async function savePrice(_prev: PriceState, formData: FormData): Promise<PriceState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin" || user.aal !== "aal2") return { error: "generic" };
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };
  const { id, list, sale, label, starts, ends, complete } = parsed.data;
  const listCents = toCents(list);
  const saleCents = sale?.trim() ? toCents(sale) : null;
  if (listCents === null || listCents < 100 || (sale?.trim() && (saleCents === null || saleCents >= listCents))) return { error: "invalid" };
  if (starts && ends && starts > ends) return { error: "invalid" };
  // Prezzo con Complete: solo per Save the Date e Pop-Up, più basso del listino.
  const withComplete = id === "save_the_date" || id === "save_the_date_popup";
  const completeCents = withComplete && complete?.trim() ? toCents(complete) : null;
  if (withComplete && complete?.trim() && (completeCents === null || completeCents >= listCents)) return { error: "invalid" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_prices")
    .update({
      list_price_cents: listCents,
      sale_price_cents: saleCents,
      sale_label: saleCents !== null && label ? label : null,
      sale_starts_at: saleCents !== null && starts ? dayBoundary(starts, false) : null,
      sale_ends_at: saleCents !== null && ends ? dayBoundary(ends, true) : null,
      ...(withComplete ? { complete_price_cents: completeCents } : {}),
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return { error: error.code === "23514" ? "invalid" : "generic" };
  if (!data) return { error: "generic" };
  // Il sito mostra subito i prezzi nuovi.
  revalidatePath("/", "layout");
  return { ok: true };
}
