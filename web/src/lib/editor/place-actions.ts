"use server";

import { autocomplete, closeSession, PLACE_ID, placesAvailable, SESSION_TOKEN, type PlaceSuggestion } from "@/lib/places/google";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "./steps";

export type PlaceSearchResult =
  | { ok: true; suggestions: PlaceSuggestion[] }
  | { ok: false; reason: "unavailable" | "limit" | "daily" | "notFound" | "failed" };
export type PlacePickResult = { ok: true; placeId: string } | { ok: false; reason: "unavailable" | "limit" | "daily" | "notFound" };

const LANGS = new Set(["it", "en"]);

/** Scala una richiesta dai tetti (invito e giornaliero). null: si può chiamare Google. */
async function claim(id: string, kind: "search" | "pick") {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return "notFound" as const;
  const { error } = await supabase.rpc("claim_place_search", { p_invitation: id, p_kind: kind });
  if (!error) return null;
  if (error.message.includes("place_daily_limit")) return "daily" as const;
  if (error.message.includes("place_limit")) return "limit" as const;
  return "notFound" as const;
}

/** Suggerimenti di luoghi e indirizzi mentre gli sposi scrivono (almeno 3 lettere). */
export async function searchPlaces(id: string, input: string, sessionToken: string, language: string): Promise<PlaceSearchResult> {
  if (!UUID.test(id) || typeof input !== "string" || !SESSION_TOKEN.test(sessionToken)) return { ok: false, reason: "notFound" };
  const text = input.trim().slice(0, 120);
  if (text.length < 3) return { ok: true, suggestions: [] };
  if (!placesAvailable()) return { ok: false, reason: "unavailable" };
  const blocked = await claim(id, "search");
  if (blocked) return { ok: false, reason: blocked };
  try {
    return { ok: true, suggestions: await autocomplete(text, sessionToken, LANGS.has(language) ? language : "it") };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

/** Luogo scelto: chiude la sessione dei suggerimenti (l'editor ha già l'id dal suggerimento). */
export async function pickPlace(id: string, placeId: string, sessionToken: string): Promise<PlacePickResult> {
  if (!UUID.test(id) || !PLACE_ID.test(placeId) || !SESSION_TOKEN.test(sessionToken)) return { ok: false, reason: "notFound" };
  if (!placesAvailable()) return { ok: false, reason: "unavailable" };
  const blocked = await claim(id, "pick");
  if (blocked) return { ok: false, reason: blocked };
  try {
    return { ok: true, placeId: await closeSession(placeId, sessionToken) };
  } catch {
    // Il luogo resta valido anche se Google non risponde: la sessione si chiude da sola.
    return { ok: true, placeId };
  }
}
