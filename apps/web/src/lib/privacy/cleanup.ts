import "server-only";
import { draftDeletionEmail, sendEmail } from "@/lib/email";
import { createAdminClient, removeAll } from "@/lib/supabase/admin";

export const WARNING_DAYS = 30;

export type CleanupReport = { warned: number; warnFailed: number; deleted: number; photos: number; applications: number };

function siteUrl(): string {
  return process.env.SITE_URL ?? "https://unfoldinvites.com";
}

/**
 * Pulizia notturna (decisioni del 2 dicembre):
 * 1. bozze mai pubblicate e ferme da 11 mesi: email di avviso, poi 30 giorni di tempo;
 * 2. bozze avvisate e ancora ferme: cancellate con le foto (solo se l'avviso è partito);
 * 3. candidature oltre il tempo di conservazione.
 */
export async function runCleanup(): Promise<CleanupReport> {
  const admin = createAdminClient();
  const report: CleanupReport = { warned: 0, warnFailed: 0, deleted: 0, photos: 0, applications: 0 };

  const { data: toWarn } = await admin.rpc("privacy_drafts_to_warn");
  for (const d of toWarn ?? []) {
    const deleteAfter = new Date(Date.now() + WARNING_DAYS * 86_400_000);
    const date = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" }).format(deleteAfter);
    try {
      const mail = draftDeletionEmail({ couple: d.couple.trim() === "e" ? "la vostra bozza" : d.couple, date, siteUrl: siteUrl() });
      await sendEmail({ ...mail, to: d.email });
    } catch (e) {
      // Senza avviso non si cancella: si riprova la notte dopo.
      console.error("[pulizia] avviso non inviato", d.invitation_id, e);
      report.warnFailed++;
      continue;
    }
    await admin.from("draft_deletion_notices").insert({ invitation_id: d.invitation_id, delete_after: deleteAfter.toISOString() });
    report.warned++;
  }

  const { data: toDelete } = await admin.rpc("privacy_drafts_to_delete");
  for (const d of toDelete ?? []) {
    report.photos += await removeAll(admin, "invitation-photos", `${d.owner_id}/${d.invitation_id}`);
    const { error } = await admin.from("invitations").delete().eq("id", d.invitation_id).eq("status", "draft");
    if (!error) report.deleted++;
  }

  const { data: purged } = await admin.rpc("privacy_purge_applications");
  report.applications = purged ?? 0;
  return report;
}
