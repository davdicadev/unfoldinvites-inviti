/**
 * Pagina a cui tornare dopo l'accesso. Accetta solo percorsi interni dell'area indicata,
 * così un link malevolo (?next=https://…) non può mandare altrove.
 */
export function safeNextPath(next: string | null | undefined, area: "/app" | "/pro" | "/admin", fallback: string = area): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  let url: URL;
  try {
    url = new URL(next, "https://unfold.invalid");
  } catch {
    return fallback;
  }
  if (url.origin !== "https://unfold.invalid") return fallback;
  if (url.pathname !== area && !url.pathname.startsWith(`${area}/`)) return fallback;
  if (url.pathname.startsWith(`${area}/accesso`)) return fallback;
  return url.pathname + url.search;
}
