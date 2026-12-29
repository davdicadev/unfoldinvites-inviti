// Ritaglio di una foto dentro la cornice del design (scelto nell'editor): x e y sono il punto
// da tenere (0–100), zoom l'ingrandimento (1–3). La cornice riempie sempre tutto lo spazio.

const clamp = (v, min, max, fallback) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback);
const round = (v) => Math.round(v * 100) / 100;

/** Le regole CSS del ritaglio, o null se la foto è centrata come di partenza. Solo numeri, mai testo libero. */
export function cropRules(crop) {
  if (!crop || typeof crop !== 'object') return null;
  const x = round(clamp(crop.x, 0, 100, 50));
  const y = round(clamp(crop.y, 0, 100, 50));
  const zoom = round(clamp(crop.zoom, 1, 3, 1));
  if (x === 50 && y === 50 && zoom === 1) return null;
  return { 'object-position': `${x}% ${y}%`, 'transform-origin': `${x}% ${y}%`, scale: String(zoom) };
}

/** Lo stesso, come valore dell'attributo style. */
export function cropStyle(crop) {
  const rules = cropRules(crop);
  return rules ? Object.entries(rules).map(([k, v]) => `${k}:${v}`).join(';') : '';
}
