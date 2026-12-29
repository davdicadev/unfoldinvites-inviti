import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

const load = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  // Con un segnale React non riusa la risposta della lettura fatta poco prima.
  const read = () => supabase.from("studio_members").select("role, studios(*)").eq("user_id", user.id).order("created_at").limit(1).abortSignal(AbortSignal.timeout(10_000)).maybeSingle();
  let { data } = await read();
  // Primo accesso di un collaboratore invitato con questa email.
  if (!data?.studios && (await supabase.rpc("accept_studio_invites")).data) ({ data } = await read());
  const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
  return { user, supabase, name: profile?.display_name ?? null, member: data?.studios ? { role: data.role, studio: data.studios } : null };
});

/** Chi è entrato e il suo studio; null se non ha uno studio (o non ha fatto l'accesso). */
export async function studioSession() {
  const s = await load();
  if (!s?.member) return null;
  const { role, studio } = s.member;
  return { user: s.user, supabase: s.supabase, name: s.name, role, studio, owner: role === "owner", editor: role !== "viewer" && studio.status !== "suspended" };
}
export type StudioSession = NonNullable<Awaited<ReturnType<typeof studioSession>>>;

/** Per le pagine di Unfold Pro: senza accesso o senza studio si va dove serve. */
export async function requireStudio(): Promise<StudioSession> {
  const s = await load();
  if (!s) redirect("/pro/accesso");
  return (await studioSession()) ?? redirect("/pro/benvenuto");
}

export const proUser = load;
