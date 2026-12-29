"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Uscita dal backoffice, con o senza la seconda verifica. */
export async function adminSignOutAny() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/admin/accesso");
}
