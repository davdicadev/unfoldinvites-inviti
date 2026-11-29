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
    "connect-src": ["'self'", supabase, ...(isDev ? ["ws:"] : [])],
    "frame-src": [turnstile],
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
