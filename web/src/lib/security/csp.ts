/**
 * Content Security Policy rigorosa con nonce per richiesta.
 * Nuovi servizi esterni (Supabase, Turnstile, …) vanno aggiunti qui, con un test.
 */
export type CspOptions = {
  nonce: string;
  isDev: boolean;
  /** Origini extra per fetch/websocket (es. Supabase). */
  connectSrc?: string[];
  /** Origini extra per le immagini (i loghi degli studi). */
  imgSrc?: string[];
  /** Origini extra per audio e video (la libreria musicale). */
  mediaSrc?: string[];
  /** Origini degli iframe (Turnstile nelle pagine di accesso). */
  frameSrc?: string[];
};

export function buildCsp({ nonce, isDev, connectSrc = [], imgSrc = [], mediaSrc = [], frameSrc = [] }: CspOptions): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(isDev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", `'nonce-${nonce}'`],
    "img-src": ["'self'", "blob:", "data:", ...imgSrc],
    "font-src": ["'self'"],
    "media-src": ["'self'", ...mediaSrc],
    "connect-src": ["'self'", ...connectSrc],
    "frame-src": ["'self'", ...frameSrc],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const policy = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (!isDev) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/**
 * CSP delle pagine dell'invito servite dalla piattaforma (/frame: anteprima e demo).
 * L'invito carica solo file propri (/t/…) e le foto da Supabase Storage; si può
 * incorporare solo nel sito stesso (anteprima dal vivo dell'editor desktop).
 */
export function buildFrameCsp({ mediaOrigins = [] }: { mediaOrigins?: string[] } = {}): string {
  const media = mediaOrigins.map((u) => new URL(u).origin);
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    ["img-src 'self' data: blob:", ...media].join(" "),
    ["media-src 'self'", ...media].join(" "),
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'self'",
  ].join("; ");
}
