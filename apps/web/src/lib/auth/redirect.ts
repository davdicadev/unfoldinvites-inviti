/**
 * Dopo il login si torna alla pagina richiesta, ma solo se è un percorso interno.
 * Evita i redirect aperti verso altri siti (//evil.com, https://…, /\evil.com).
 */
export function safeNextPath(next: string | null | undefined, fallback = "/area"): string {
  if (!next || typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\r\n\t]/.test(next) || next.includes("\\")) return fallback;
  try {
    const url = new URL(next, "http://unfold.local");
    if (url.origin !== "http://unfold.local") return fallback;
    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}
