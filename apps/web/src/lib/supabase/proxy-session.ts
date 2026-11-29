import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { publicEnv } from "@/lib/env";
import type { Database } from "./database.types";

export type SessionClaims = { sub: string; aal?: string; role?: string } | null;

/**
 * Rinnova la sessione Supabase (se serve) e scrive i cookie aggiornati sulla risposta.
 * Restituisce i claim del token verificato, oppure null se l'utente non è collegato.
 */
export async function refreshSession(request: NextRequest, response: NextResponse): Promise<SessionClaims> {
  const supabase = createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );
  // getClaims verifica il token (firma e scadenza); non fidarsi di getSession lato server.
  const { data } = await supabase.auth.getClaims();
  return (data?.claims as SessionClaims) ?? null;
}
