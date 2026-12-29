"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Esce da questo dispositivo e torna all'accesso dei planner. */
export async function proSignOut() {
  await (await createClient()).auth.signOut({ scope: "local" });
  redirect("/pro/accesso");
}
