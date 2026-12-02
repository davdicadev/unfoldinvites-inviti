"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { setSuspended } from "@/lib/publish/worker-client";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Ritira un invito pubblicato (offline subito) o lo rimette online. Solo l'admin.
 * Prima il database (registro), poi il Worker: se il Worker non risponde si riprova.
 */
export async function setInvitationSuspended(id: string, suspended: boolean, reason: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin" || user.aal !== "aal2" || !UUID.test(id)) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_set_invitation_suspended", { p_id: id, p_suspended: suspended, p_reason: reason.slice(0, 200) });
  if (!(data as { ok?: boolean } | null)?.ok) return false;
  try {
    await setSuspended(id, suspended);
  } catch (e) {
    console.error("[admin] ritiro invito", e);
    return false;
  }
  revalidatePath(`/admin/inviti/${id}`);
  return true;
}
