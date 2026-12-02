/** Content Security Policy rigorosa, con nonce diverso a ogni richiesta. */
export function buildCsp({ nonce, isDev, supabaseUrl, upgradeInsecure = !isDev }: { nonce: string; isDev: boolean; supabaseUrl: string; upgradeInsecure?: boolean }): string {
  const supabase = new URL(supabaseUrl).origin;
  const turnstile = "https://challenges.cloudflare.com";
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", turnstile, ...(isDev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", `'nonce-${nonce}'`],
    "img-src": ["'self'", "blob:", "data:", supabase],
    "font-src": ["'self'"],
    // Video delle recensioni (link firmati di Supabase Storage) e file scelti dall'utente
    // (blob:, per leggerne la durata prima del caricamento).
    "media-src": ["'self'", "blob:", supabase],
    "connect-src": ["'self'", supabase, ...(isDev ? ["ws:"] : [])],
    "frame-src": ["'self'", turnstile],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (upgradeInsecure) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/**
 * CSP della pagina dell'invito mostrata in anteprima (dentro un iframe del sito).
 * Script solo dal sito (gli asset del template), stili in linea ammessi perché il
 * template usa variabili CSS negli attributi style (i valori degli sposi sono
 * sempre passati per l'escape), incorporabile solo dal sito stesso.
 */
export function buildFrameCsp({ supabaseUrl }: { supabaseUrl: string }): string {
  const supabase = new URL(supabaseUrl).origin;
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabase}`,
    `media-src 'self' ${supabase}`,
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'self'",
  ].join("; ");
}
