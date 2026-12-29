"use server";

import { getLocale } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { ownInvitation } from "@/lib/guests/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { invitationContext } from "./context";
import { coupleNames, noticeTargets, writeNotice } from "./notice";

/** Accende o spegne gli avvisi via email per le nuove risposte (per un invito dello studio, solo lo studio). */
export async function setNotice(id: string, on: boolean): Promise<{ ok: boolean }> {
  const inv = await ownInvitation(id, true);
  const user = await getCurrentUser();
  if (!inv || !user?.email || typeof on !== "boolean") return { ok: false };
  const { error } = await inv.supabase.from("invitations").update({ notify_replies: on }).eq("id", inv.id);
  const ctx = error ? null : await invitationContext(id);
  if (!ctx) return { ok: false };
  try {
    await writeNotice(inv.id, noticeTargets(id, { ...ctx, notify: on }, user, (await getLocale()) as Locale, coupleNames(inv.content)));
    return { ok: true };
  } catch (e) {
    console.error("Avvisi non aggiornati", inv.id, e instanceof Error ? e.message : e);
    return { ok: false };
  }
}
