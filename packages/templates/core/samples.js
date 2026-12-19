// Testi e foto d'esempio rimasti nella bozza.
// Alla pubblicazione la coppia vede l'elenco delle pagine da sistemare (e può
// pubblicare comunque). Contano solo i campi personali (luoghi, indirizzi, IBAN,
// testi, domande e risposte) e le foto segnaposto: titoli e frasi di rito come
// "Dress code" o "Insieme alle loro famiglie" vanno bene così.

import { isLocalizedValue } from './l10n.js';

const PERSONAL_KEYS = new Set(['venue', 'address', 'iban', 'ibanHolder', 'listUrl', 'mapsQuery', 'q', 'a', 'text', 'lead']);

function strings(value, key, out) {
  if (value == null) return out;
  if (typeof value === 'string') {
    out.push({ key, text: value.trim() });
    return out;
  }
  if (isLocalizedValue(value)) {
    for (const v of Object.values(value)) out.push({ key, text: String(v).trim() });
    return out;
  }
  if (Array.isArray(value)) {
    for (const v of value) strings(v, key, out);
    return out;
  }
  if (typeof value === 'object') for (const [k, v] of Object.entries(value)) strings(v, k, out);
  return out;
}

/**
 * @returns {{ index: number, type: string, photos: boolean, texts: number }[]}
 *   per ogni pagina accesa con contenuti d'esempio: foto segnaposto e numero di testi uguali all'esempio
 */
export function sampleContent(content, demo) {
  const demoTexts = new Set();
  for (const s of demo.sections ?? []) {
    for (const { key, text } of strings(s, null, [])) {
      if (PERSONAL_KEYS.has(key)) demoTexts.add(text);
    }
  }
  const out = [];
  (content.sections ?? []).forEach((s, index) => {
    if (!s || s.enabled === false) return;
    let photos = false;
    let texts = 0;
    for (const { key, text } of strings(s, null, [])) {
      if (key === 'src' && text.startsWith('assets/photos/')) photos = true;
      else if (text && PERSONAL_KEYS.has(key) && demoTexts.has(text)) texts++;
    }
    if (photos || texts) out.push({ index, type: s.type, photos, texts });
  });
  return out;
}
