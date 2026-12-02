import "server-only";
import { listRsvp } from "@/lib/publish/worker-client";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Tutti i dati di un utente, per l'export (diritto di portabilità).
 * Con la chiave di servizio: comprende anche le candidature fatte con la stessa email.
 */
export async function collectUserData(userId: string, email: string) {
  const admin = createAdminClient();
  const [{ data: invitations }, { data: reviews }, { data: clicks }, { data: applications }] = await Promise.all([
    admin.from("invitations").select("id, product, tier, template_id, status, slug, published_slug, languages, event_date, event_end_date, content, published_at, expires_at, created_at, updated_at").eq("owner_id", userId),
    admin.from("reviews").select("id, invitation_id, kind, body, video_path, rating, display_name, status, created_at").eq("author_id", userId),
    admin.from("waitlist_events").select("product, tier, template_id, invitation_id, wants_email, created_at").eq("user_id", userId),
    admin.from("applications").select("names, email, event_date, location, guests, preferred_template, message, status, created_at").eq("email", email.trim().toLowerCase()),
  ]);
  const guests: Record<string, unknown[]> = {};
  for (const inv of invitations ?? []) {
    if (inv.status !== "published") continue;
    try {
      guests[inv.id] = await listRsvp(inv.id);
    } catch {
      guests[inv.id] = [];
    }
  }
  return {
    exportedAt: new Date().toISOString(),
    account: { email },
    invitations: invitations ?? [],
    guestResponses: guests,
    reviews: reviews ?? [],
    purchaseClicks: clicks ?? [],
    applications: applications ?? [],
  };
}
