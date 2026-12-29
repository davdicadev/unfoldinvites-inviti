"use server";

import type { InvitationContent } from "@unfold/templates";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PHOTO_BUCKET, uploadRefs } from "@/lib/editor/media-check";
import { UUID } from "@/lib/editor/steps";
import { rsvpDb } from "@/lib/guests/server";
import { publishStore } from "@/lib/publish/store";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Cancella un invito con tutto quello che gli appartiene: prima l'indirizzo online (gli ospiti non
 * lo aprono più), poi pagine, foto, risposte e, per ultima, la riga nel database. Se qualcosa si
 * ferma a metà, la riga c'è ancora e si può ripetere.
 */
async function wipe(supabase: Supabase, id: string): Promise<boolean> {
  const { data: files, error } = await supabase.rpc("invitation_files", { p_invitation: id });
  if (error || !files?.length) return false;
  const ids = files.map((f) => f.id);
  const { data: rows } = await supabase.from("invitations").select("id, published_slug, published_content").in("id", ids);
  const store = await publishStore();
  const db = await rsvpDb();
  for (const f of files) {
    const row = rows?.find((r) => r.id === f.id);
    const slugs = new Set([...f.slugs, ...(row?.published_slug ? [row.published_slug] : [])]);
    await store.remove([...slugs].map((s) => `s/${s}.json`));
    const online = row?.published_content ? [...uploadRefs(row.published_content as unknown as InvitationContent, f.id)] : [];
    // Le cartelle p/<chi ha caricato>/<invito>/ intere: ci può essere anche una foto già tolta dalla bozza.
    const folders = new Set([...f.photos, ...online].map((p) => `p/${p.split("/").slice(0, 2).join("/")}/`));
    const keys = (await Promise.all([`i/${f.id}/`, ...folders].map((prefix) => store.list(prefix)))).flat();
    await store.remove([...keys, ...["r", "g", "k", "n", "x", "e"].map((k) => `${k}/${f.id}.json`)]);
    if (f.photos.length) {
      const { error: photoError } = await supabase.storage.from(PHOTO_BUCKET).remove(f.photos);
      if (photoError) throw new Error(photoError.message);
    }
    for (const table of ["rsvp_responses", "rsvp_notices", "invite_opens"]) await db.prepare(`DELETE FROM ${table} WHERE invitation_id = ?`).bind(f.id).run();
  }
  const { error: rowError } = await supabase.rpc("delete_invitation", { p_invitation: id });
  return !rowError;
}

export type DeleteResult = { ok: false; reason: "failed" | "studio" };

export async function deleteInvitation(id: string): Promise<DeleteResult> {
  if (!UUID.test(id)) return { ok: false, reason: "failed" };
  const supabase = await createClient();
  const { data: inv } = await supabase.from("invitations").select("studio_id").eq("id", id).maybeSingle();
  try {
    if (!inv || !(await wipe(supabase, id))) return { ok: false, reason: "failed" };
  } catch (e) {
    console.error("Invito non cancellato", id, e instanceof Error ? e.message : e);
    return { ok: false, reason: "failed" };
  }
  revalidatePath("/app", "layout");
  redirect(inv.studio_id ? "/pro" : "/app/inviti?cancellato=1");
}

/** Tutti gli inviti e poi l'account. Chi ha uno studio passa dall'assistenza. */
export async function deleteAccount(): Promise<DeleteResult> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) redirect("/app/accesso");
  const { count } = await supabase.from("studio_members").select("studio_id", { count: "exact", head: true }).eq("user_id", uid).eq("role", "owner");
  if (count) return { ok: false, reason: "studio" };
  try {
    const { data: own } = await supabase.from("invitations").select("id").eq("owner_id", uid).is("studio_id", null).is("parent_invitation_id", null);
    for (const inv of own ?? []) if (!(await wipe(supabase, inv.id))) return { ok: false, reason: "failed" };
    const { error } = await supabase.rpc("delete_account");
    if (error) return { ok: false, reason: error.message.includes("account_studio") ? "studio" : "failed" };
  } catch (e) {
    console.error("Account non cancellato", e instanceof Error ? e.message : e);
    return { ok: false, reason: "failed" };
  }
  await supabase.auth.signOut({ scope: "local" });
  redirect("/app/accesso?addio=1");
}
