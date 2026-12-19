"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Esce da questo dispositivo e torna all'accesso. */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/app/accesso");
}
