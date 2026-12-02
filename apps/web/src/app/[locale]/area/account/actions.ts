"use server";

import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { unpublish } from "@/lib/publish/worker-client";
import { createAdminClient, removeAll } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type DeleteState = { error?: "confirm" | "staff" | "generic" } | undefined;

/**
 * Elimina l'account e tutti i suoi dati (decisione del 2 dicembre: dall'area clienti):
 * inviti pubblicati offline e cancellati da R2 con le risposte degli ospiti, foto e video,
 * candidature con la stessa email, poi l'utente (bozze, recensioni e click vanno con lui).
 */
export async function deleteAccount(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  const user = await getCurrentUser();
  if (!user) return { error: "generic" };
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "ELIMINA") return { error: "confirm" };
  // Gli account dello staff si chiudono dal backoffice, non da qui.
  if (user.role !== "customer") return { error: "staff" };

  const admin = createAdminClient();
  try {
    const { data: published } = await admin.from("invitations").select("id, invitation_slugs(slug)").eq("owner_id", user.id).eq("status", "published");
    for (const inv of published ?? []) {
      const slugs = ((inv.invitation_slugs as { slug: string }[] | null) ?? []).map((s) => s.slug);
      await unpublish(inv.id, slugs);
    }
    await removeAll(admin, "invitation-photos", user.id);
    await removeAll(admin, "review-videos", user.id);
    await admin.from("applications").delete().eq("email", user.email.trim().toLowerCase());
    // Nel registro resta solo che un account è stato eliminato, senza dati personali.
    await admin.from("audit_log").insert({ action: "account.deleted", target_table: "profiles", target_id: user.id, details: {} });
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw error;
  } catch (e) {
    console.error("[account] eliminazione", e);
    return { error: "generic" };
  }
  const supabase = await createClient();
  await supabase.auth.signOut().catch(() => null);
  redirect({ href: { pathname: "/", query: { account: "eliminato" } }, locale: await getLocale() });
}
