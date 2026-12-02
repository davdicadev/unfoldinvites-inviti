import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * Statistiche del wizard (decisione del 1° dicembre): contatori giornalieri anonimi per
 * i primi passi, e il primo arrivo di ogni bozza a ogni passo. Mai bloccanti: un errore
 * qui non deve fermare la coppia.
 */
export async function trackFunnel(step: "template" | "email" | "code"): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.rpc("track_funnel", { p_step: step });
  } catch {
    // statistiche: si ignora
  }
}

export async function trackInvitationStep(invitationId: string, step: string): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.rpc("track_invitation_step", { p_invitation: invitationId, p_step: step });
  } catch {
    // statistiche: si ignora
  }
}
