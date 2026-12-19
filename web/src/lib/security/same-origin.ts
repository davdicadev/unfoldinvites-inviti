// Le Server Action controllano già l'origine; i Route Handler che modificano dati no.
// Una richiesta che cambia qualcosa deve partire da una pagina del nostro sito.

export function isSameOrigin(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
