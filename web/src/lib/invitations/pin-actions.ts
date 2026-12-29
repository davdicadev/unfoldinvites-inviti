"use server";

import { revalidatePath } from "next/cache";
import { ownInvitation } from "@/lib/guests/server";
import { invitationPin, writeLock } from "./pin";

export type PinResult = { ok: true; pin: string | null; updatedAt: string } | { ok: false };

/** Accende il PIN, ne crea uno nuovo ("new") o lo spegne ("off"). */
export async function setPin(invitationId: string, mode: "new" | "off"): Promise<PinResult> {
  const inv = await ownInvitation(invitationId, true);
  if (!inv || (mode !== "new" && mode !== "off")) return { ok: false };
  // Il numero vero lo decide il database (trigger): qui basta un valore diverso da quello attuale.
  const { data, error } = await inv.supabase
    .from("invitations")
    .update({ pin_version: mode === "off" ? null : (inv.pin_version ?? 0) + 1 })
    .eq("id", inv.id)
    .select("pin_version, updated_at")
    .maybeSingle();
  if (error || !data) return { ok: false };
  try {
    const pin = await invitationPin(inv.id, data.pin_version);
    await writeLock(inv.id, pin);
    revalidatePath(`/app/inviti/${inv.id}/privacy`);
    revalidatePath(`/pro/matrimoni/${inv.id}`);
    return { ok: true, pin, updatedAt: data.updated_at };
  } catch (e) {
    console.error("PIN non aggiornato", inv.id, e instanceof Error ? e.message : e);
    return { ok: false };
  }
}
