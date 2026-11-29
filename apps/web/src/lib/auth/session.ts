import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type Role = Database["public"]["Enums"]["user_role"];
export type CurrentUser = { id: string; email: string; role: Role; aal: "aal1" | "aal2" };

/** L'utente collegato, letto dal token verificato e dal suo profilo. null se non collegato. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const { data: profile } = await supabase.from("profiles").select("id, email, role").eq("id", claims.sub).single();
  if (!profile) return null;
  return {
    id: profile.id,
    email: profile.email,
    role: profile.role,
    aal: claims.aal === "aal2" ? "aal2" : "aal1",
  };
});

export function isStaff(role: Role): boolean {
  return role === "admin" || role === "collaborator";
}
