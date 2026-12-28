// Colori del dress code: si salvano sempre come esadecimale (#RRGGBB). La quadricromia
// (CMYK) è solo un modo di inserirli: la conversione è quella per lo schermo, senza profili
// di stampa, quindi un colore stampato può risultare un po' diverso.

export type Cmyk = { c: number; m: number; y: number; k: number };

/** "#abc", "abc", "#AABBCC" → "#AABBCC"; altrimenti null. */
export function parseHex(text: string): string | null {
  const v = text.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(v)) return `#${[...v].map((x) => x + x).join("")}`.toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(v)) return `#${v}`.toUpperCase();
  return null;
}

export function hexToCmyk(hex: string): Cmyk {
  const h = parseHex(hex) ?? "#000000";
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const k = 1 - Math.max(r, g, b);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  const pct = (x: number) => Math.round(((1 - x - k) / (1 - k)) * 100);
  return { c: pct(r), m: pct(g), y: pct(b), k: Math.round(k * 100) };
}

export function cmykToHex({ c, m, y, k }: Cmyk): string {
  const clamp = (v: number) => Math.min(100, Math.max(0, Number.isFinite(v) ? v : 0)) / 100;
  const ch = (x: number) => Math.round(255 * (1 - clamp(x)) * (1 - clamp(k)));
  return `#${[c, m, y].map((x) => ch(x).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}
