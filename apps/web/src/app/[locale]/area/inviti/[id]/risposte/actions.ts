"use server";

import { revalidatePath } from "next/cache";
import { deleteRsvp } from "@/lib/publish/worker-client";
import { loadInvitation, UUID } from "@/lib/wizard/server";

/** La coppia elimina una risposta (per esempio un doppione). Solo sui propri inviti. */
export async function deleteResponse(invitationId: string, responseId: string): Promise<boolean> {
  if (!UUID.test(invitationId) || !/^[0-9a-f]{32}$/.test(responseId)) return false;
  const inv = await loadInvitation(invitationId);
  if (!inv) return false;
  const ok = await deleteRsvp(inv.id, responseId).catch(() => false);
  revalidatePath("/[locale]/area/inviti/[id]/risposte", "page");
  return ok;
}
