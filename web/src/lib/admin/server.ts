import "server-only";
import { redirect } from "next/navigation";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { secondFactorUntil, secondFactorValid } from "./session";

/** Sessione dell'admin con verifica recente, o null. Il database rifà lo stesso controllo a ogni chiamata. */
export async function adminSession() {
  const user = await getCurrentUser();
  if (!user || !secondFactorValid(user.claims)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (data?.role !== "admin") return null;
  return { user, supabase, until: secondFactorUntil(user.claims)! };
}

/** Per le pagine del backoffice: senza la doppia verifica si torna all'accesso. */
export async function requireAdmin() {
  return (await adminSession()) ?? redirect("/admin/accesso");
}
