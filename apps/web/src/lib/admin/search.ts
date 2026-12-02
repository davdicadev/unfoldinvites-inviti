/**
 * Filtro di ricerca "contiene" su più colonne per PostgREST (.or(...)).
 * Il testo viene ripulito dai caratteri che hanno un significato nei filtri
 * (virgole, parentesi, virgolette, jolly) e messo tra virgolette.
 */
export function ilikeAny(columns: string[], text: string): string | null {
  const clean = text.replace(/[%_*,()"'\\:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  if (!clean) return null;
  return columns.map((c) => `${c}.ilike."%${clean}%"`).join(",");
}
