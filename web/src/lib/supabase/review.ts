import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/** Client senza sessione che manda il codice di un link di approvazione: lo legge la RLS delle foto. */
export function reviewClient(token: string) {
  const { url, key } = supabaseEnv();
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { "x-review-token": token } } });
}
