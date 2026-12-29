"use server";

import { getLocale } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { ownInvitation } from "@/lib/guests/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { writeNotice } from "./notice";

/** Accende o spegne gli avvisi via email per le nuove risposte. */
export async function setNotice(id: string, on: boolean): Promise<{ ok: boolean }> {
  const inv = await ownInvitation(id);
  const user = await getCurrentUser();
  if (!inv || !user?.email || typeof on !== "boolean") return { ok: false };
  const { error } = await inv.supabase.from("invitations").update({ notify_replies: on }).eq("id", inv.id);
  if (error) return { ok: false };
  try {
    await writeNotice(inv.id, on ? { email: user.email, lang: (await getLocale()) as Locale } : null);
    return { ok: true };
  } catch (e) {
    console.error("Avvisi non aggiornati", inv.id, e instanceof Error ? e.message : e);
    return { ok: false };
  }
}
