"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type CreateCodesState = { codes?: string[]; error?: boolean } | undefined;

const schema = z.object({
  count: z.coerce.number().int().min(1).max(200),
  product: z.enum(["invitation", "save_the_date", "save_the_date_popup"]),
  note: z.string().trim().max(200).optional(),
  expires: z.union([z.literal(""), z.iso.date()]).optional(),
});

/** Codici regalo monouso. La funzione del database controlla di nuovo: admin con 2FA, e lascia traccia nel registro. */
export async function createGiftCodes(_prev: CreateCodesState, formData: FormData): Promise<CreateCodesState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin" || user.aal !== "aal2") return { error: true };
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: true };
  const { count, product, note, expires } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_create_gift_codes", {
    p_count: count,
    p_product: product,
    p_note: note ?? "",
    // Fine giornata, ora italiana.
    p_expires_at: expires ? new Date(`${expires}T23:59:59+01:00`).toISOString() : (null as unknown as string),
  });
  if (error || !data) return { error: true };
  revalidatePath("/[locale]/admin/codici", "page");
  return { codes: data as unknown as string[] };
}
