import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/**
 * Rinnova la sessione (se serve) e restituisce l'utente verificato.
 * I cookie aggiornati vanno scritti sulla risposta che il proxy restituisce: `applyTo(response)`.
 */
export async function readSession(request: NextRequest) {
  const { url, key } = supabaseEnv();
  const pending: Array<{ name: string; value: string; options: Parameters<NextResponse["cookies"]["set"]>[2] }> = [];
  const pendingHeaders: Record<string, string> = {};

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const c of cookiesToSet) {
          request.cookies.set(c.name, c.value);
          pending.push(c);
        }
        Object.assign(pendingHeaders, headers);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub ?? null;

  return {
    userId,
    applyTo(response: NextResponse) {
      for (const { name, value, options } of pending) response.cookies.set(name, value, options);
      for (const [k, v] of Object.entries(pendingHeaders)) response.headers.set(k, v);
      return response;
    },
  };
}
