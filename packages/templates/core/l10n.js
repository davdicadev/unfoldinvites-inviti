// Testi in più lingue.
// Un testo traducibile è una stringa (scritta nella lingua principale) oppure
// un oggetto { it: "…", en: "…" }. Qui si sceglie la versione da mostrare.

export const LOCALES = ['it', 'en', 'es', 'fr', 'de', 'pt', 'nl', 'ar'];
export const RTL = new Set(['ar']);

export function isLocalizedValue(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length > 0 && keys.every((k) => LOCALES.includes(k)) && keys.every((k) => typeof value[k] === 'string');
}

/** Il testo nella lingua richiesta, altrimenti nella principale, altrimenti il primo disponibile. */
export function pickText(value, lang, primary) {
  if (!isLocalizedValue(value)) return value;
  const hit = (l) => (typeof value[l] === 'string' && value[l].trim() !== '' ? value[l] : null);
  return hit(lang) ?? hit(primary) ?? Object.values(value).find((v) => v.trim() !== '') ?? '';
}

/** Copia dei contenuti con ogni testo nella lingua scelta. */
export function resolveLanguage(content, lang) {
  const primary = content.languages?.[0] ?? 'it';
  const walk = (v) => {
    if (Array.isArray(v)) return v.map(walk);
    if (isLocalizedValue(v)) return pickText(v, lang, primary);
    if (v && typeof v === 'object') {
      const out = {};
      for (const [k, x] of Object.entries(v)) out[k] = walk(x);
      return out;
    }
    return v;
  };
  const resolved = walk(content);
  resolved.meta = { ...(resolved.meta || {}), lang, dir: RTL.has(lang) ? 'rtl' : 'ltr' };
  return resolved;
}

/**
 * Percorsi relativi → URL completi:
 *   "assets/…"  asset del template (foto di esempio, audio di prova)
 *   "upload://…" foto caricate dagli sposi (storage privato, servite da mediaBase)
 */
export function resolveAssets(content, assetBase, mediaBase = null) {
  const base = assetBase.endsWith('/') ? assetBase : `${assetBase}/`;
  // mediaBase: prefisso URL, oppure funzione percorso → URL (pubblicazione).
  const media = typeof mediaBase === 'function' ? mediaBase
    : mediaBase ? (p) => (mediaBase.endsWith('/') ? mediaBase : `${mediaBase}/`) + p : null;
  const walk = (v) => {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out = {};
      for (const [k, x] of Object.entries(v)) out[k] = walk(x);
      return out;
    }
    if (typeof v === 'string' && v.startsWith('assets/')) return base + v;
    if (typeof v === 'string' && v.startsWith('upload://')) return media ? media(v.slice(9)) : '';
    return v;
  };
  return walk(content);
}
