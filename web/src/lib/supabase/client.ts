"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

// Le chiamate di accesso partono dal browser: così Supabase applica i limiti di frequenza
// all'indirizzo IP di chi prova, non a quello del server.
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
