import "server-only";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Segna un passo dell'editor, una volta per invito e senza dati personali. Non rallenta la pagina. */
export async function trackStep(invitationId: string, event: string) {
  // I cookie si leggono qui: dentro after(), in una pagina, non si può più.
  const supabase = await createClient();
  after(async () => {
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims) return;
    // Solo i passi degli sposi: l'admin che guarda un'anteprima non conta.
    const { data: own } = await supabase.from("invitations").select("id").eq("id", invitationId).eq("owner_id", data.claims.sub).maybeSingle();
    if (own) await supabase.from("funnel_events").insert({ invitation_id: invitationId, event });
  });
}
