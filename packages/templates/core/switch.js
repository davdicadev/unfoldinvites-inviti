// Cambio busta: gli stessi contenuti in un'altra collezione. Tutto guidato dagli schemi, senza
// regole per singolo template. Quello che gli sposi hanno scritto resta; i testi e le foto
// d'esempio diventano quelli della nuova collezione; dove la nuova ha limiti più stretti si
// tolgono le foto in più e i testi troppo lunghi tornano all'esempio (e la sezione si segnala).

import { setLanguages, syncDerived } from './draft.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const at = (root, keys) => keys.reduce((v, k) => v?.[k], root);

/** Definizione di un campo nello schema, seguendo $ref, items e oneOf/anyOf. */
function definition(schema, content, keys) {
  const deref = (n) => {
    while (n?.$ref) n = n.$ref.slice(2).split('/').reduce((v, k) => v?.[k], schema);
    return n;
  };
  let node = schema;
  let rest = keys;
  if (keys[0] === 'sections' && keys.length > 1) {
    node = schema.$defs[content.sections[keys[1]]?.type];
    rest = keys.slice(2);
  }
  for (const k of rest) {
    node = deref(node);
    const options = [node, ...(node?.oneOf ?? []), ...(node?.anyOf ?? [])].map(deref);
    const hit = options.find((o) => (/^\d+$/.test(k) ? o?.items : o?.properties?.[k]));
    node = /^\d+$/.test(k) ? hit?.items : hit?.properties?.[k];
  }
  node = deref(node);
  return [node, ...(node?.oneOf ?? []), ...(node?.anyOf ?? [])].map(deref).find((o) => o?.properties || o?.maxItems) ?? node;
}

/** Foto d'esempio (assets/…) della vecchia collezione che la nuova non ha. */
function dropForeignAssets(value, demoText) {
  const foreign = (v) => typeof v?.src === 'string' && v.src.startsWith('assets/') && !demoText.includes(`"${v.src}"`);
  if (Array.isArray(value)) return value.filter((v) => !foreign(v)).map((v) => dropForeignAssets(v, demoText));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([, v]) => !foreign(v)).map(([k, v]) => [k, dropForeignAssets(v, demoText)]));
  }
  return value;
}

/**
 * @param {object} content contenuti attuali
 * @param {object} from template attuale
 * @param {object} to template nuovo
 * @param {(content: object) => { errors: { path: string, code: string }[] }} validate validatore del nuovo
 * @returns {{ content: object, adjusted: string[] }} adjusted: tipi di sezione da ricontrollare
 */
export function switchTemplate(content, from, to, validate) {
  const oldDemo = setLanguages(from.demo, content.languages);
  const demo = setLanguages(to.demo, content.languages);
  const demoText = JSON.stringify(demo);
  const nth = (sections, list, i) => sections.filter((s) => s.type === list[i].type)[list.slice(0, i).filter((s) => s.type === list[i].type).length];

  const next = structuredClone(content);
  next.template = demo.template;
  next.schemaVersion = demo.schemaVersion;
  next.envelope = structuredClone(demo.envelope);
  next.sections = (content.sections ?? []).map((s, i, list) => {
    const before = nth(oldDemo.sections, list, i);
    const after = nth(demo.sections, list, i);
    const out = {};
    for (const [k, v] of Object.entries(s)) {
      const sample = before && after && !['id', 'type', 'day', 'enabled'].includes(k) && same(v, before[k]);
      if (!sample) out[k] = v;
      else if (after[k] !== undefined) out[k] = structuredClone(after[k]);
    }
    const kept = dropForeignAssets(out, demoText);
    // Le foto d'esempio tolte da un elenco misto lasciano il posto a quelle della nuova collezione.
    for (const [k, v] of Object.entries(kept)) {
      const lost = Array.isArray(v) ? out[k].length - v.length : 0;
      if (lost && Array.isArray(after?.[k])) v.push(...structuredClone(after[k].slice(0, lost)));
    }
    return kept;
  });

  const adjusted = new Set();
  // Ogni passaggio corregge un limite dello schema; di solito ne basta uno.
  for (let round = 0; round < 6; round++) {
    const { errors } = validate(next);
    if (!errors.length) break;
    for (const { path, code } of errors) {
      const keys = path.split('/').slice(1);
      const def = definition(to.schema, next, keys);
      const value = at(next, keys);
      if (value === undefined) continue;
      if (code === 'additionalProperties') {
        for (const k of Object.keys(value)) if (!def?.properties?.[k]) delete value[k];
        continue;
      }
      if (code === 'maxItems') value.length = def.maxItems;
      else {
        // Testo troppo lungo o valore non previsto: l'esempio della nuova collezione, o niente.
        const inSection = keys[0] === 'sections';
        const source = inSection ? nth(demo.sections, next.sections, Number(keys[1])) : demo;
        const sample = at(source, inSection ? keys.slice(2) : keys);
        const parent = at(next, keys.slice(0, -1));
        if (sample === undefined) delete parent[keys.at(-1)];
        else parent[keys.at(-1)] = structuredClone(sample);
      }
      if (keys[0] === 'sections') adjusted.add(next.sections[keys[1]].type);
    }
  }
  return { content: syncDerived(next), adjusted: [...adjusted] };
}
