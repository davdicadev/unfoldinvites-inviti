/**
 * Id della sezione nell'HTML dell'invito, calcolato come fa il template (render.js):
 * l'id salvato, oppure il tipo, con un numero dalla seconda sezione dello stesso tipo
 * (contando solo quelle mostrate). null se la sezione non compare nell'invito.
 */
export function previewAnchor(
  sections: { type: string; id?: string; enabled?: boolean }[],
  index: number,
  hidden: (type: string) => boolean = () => false,
): string | null {
  const s = sections[index];
  if (!s || s.enabled === false || hidden(s.type)) return null;
  if (s.id) return s.id;
  let count = 0;
  for (let j = 0; j <= index; j++) {
    const x = sections[j];
    if (x.type === s.type && x.enabled !== false && !hidden(x.type)) count++;
  }
  return count > 1 ? `${s.type}-${count}` : s.type;
}
