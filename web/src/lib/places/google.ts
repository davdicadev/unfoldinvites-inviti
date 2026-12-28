import "server-only";

// Google Places API (New), chiamata solo dal server: Google vede il testo cercato e la
// chiave, non l'IP né i dati degli sposi. Nessuno script di Google nel browser (CSP).
// Due chiamate per luogo scelto, nella stessa "sessione":
//   places:autocomplete  → i suggerimenti mentre si scrive;
//   places/{id}          → chiude la sessione chiedendo solo l'id (il dato più economico).
// Nome e indirizzo arrivano già dal suggerimento; le coordinate non servono: "Apri in Maps"
// usa l'id del luogo, l'unico dato di Google che si può conservare senza scadenza.

export const PLACE_ID = /^[A-Za-z0-9_-]{1,400}$/;
export const SESSION_TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

export type PlaceSuggestion = { placeId: string; name: string; address: string };

export class PlacesError extends Error {}

function config() {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;
  return { key, base: (process.env.GOOGLE_PLACES_BASE_URL ?? "https://places.googleapis.com").replace(/\/$/, "") };
}

export function placesAvailable(): boolean {
  return config() !== null;
}

async function call(path: string, init: RequestInit & { fieldMask: string }) {
  const c = config();
  if (!c) throw new PlacesError("unavailable");
  const res = await fetch(`${c.base}${path}`, {
    ...init,
    headers: { "content-type": "application/json", "x-goog-api-key": c.key, "x-goog-fieldmask": init.fieldMask },
    signal: AbortSignal.timeout(5000),
    cache: "no-store",
  });
  if (!res.ok) throw new PlacesError(`google_${res.status}`);
  return (await res.json()) as unknown;
}

type AutocompleteResponse = {
  suggestions?: { placePrediction?: { placeId?: string; structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } } } }[];
};

export async function autocomplete(input: string, sessionToken: string, language: string): Promise<PlaceSuggestion[]> {
  const data = (await call("/v1/places:autocomplete", {
    method: "POST",
    body: JSON.stringify({ input, sessionToken, languageCode: language, includeQueryPredictions: false }),
    fieldMask: "suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat.mainText.text,suggestions.placePrediction.structuredFormat.secondaryText.text",
  })) as AutocompleteResponse;
  return (data.suggestions ?? [])
    .flatMap((s) => {
      const p = s.placePrediction;
      const placeId = p?.placeId ?? "";
      const name = (p?.structuredFormat?.mainText?.text ?? "").trim();
      if (!PLACE_ID.test(placeId) || !name) return [];
      return [{ placeId, name: name.slice(0, 120), address: (p?.structuredFormat?.secondaryText?.text ?? "").trim().slice(0, 160) }];
    })
    .slice(0, 5);
}

/** Chiude la sessione dei suggerimenti: chiede solo l'id del luogo scelto. */
export async function closeSession(placeId: string, sessionToken: string): Promise<string> {
  const data = (await call(`/v1/places/${encodeURIComponent(placeId)}?sessionToken=${encodeURIComponent(sessionToken)}`, { method: "GET", fieldMask: "id" })) as { id?: string };
  return data.id && PLACE_ID.test(data.id) ? data.id : placeId;
}
