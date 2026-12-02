"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, isStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Pubblica, nasconde o mette in home una recensione (staff verificato). */
export async function updateReview(id: string, action: "approve" | "hide" | "feature" | "unfeature"): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role) || user.aal !== "aal2" || !UUID.test(id)) return false;
  const supabase = await createClient();
  const now = new Date().toISOString();
  const patch =
    action === "approve" ? { status: "approved" as const, approved_at: now }
    : action === "hide" ? { status: "hidden" as const, featured_at: null }
    : action === "feature" ? { featured_at: now }
    : { featured_at: null };
  const { error } = await supabase.from("reviews").update(patch).eq("id", id);
  revalidatePath("/admin", "layout");
  revalidatePath("/");
  return !error;
}
