// Testi traducibili ancora senza traduzione (passo "Traduzioni" del wizard).
// Modulo separato e senza dipendenze, così si può usare anche nel browser.

/** Testi traducibili ancora senza traduzione, per il passo "Traduzioni" del wizard. */
export function missingTranslations(content, schema) {
  const langs = content.languages ?? [];
  if (langs.length < 2) return [];
  const [primary, ...others] = langs;
  const out = [];
  const visit = (node, value, path) => {
    if (value == null || !node) return;
    const def = node.$ref ? schema.$defs[node.$ref.split('/').pop()] : node;
    if (def?.['x-localized']) {
      const text = typeof value === 'string' ? { [primary]: value } : value;
      if (typeof text !== 'object' || !String(text[primary] ?? '').trim()) return;
      for (const l of others) if (!String(text[l] ?? '').trim()) out.push({ path, lang: l });
      return;
    }
    if (Array.isArray(value) && def?.items) value.forEach((v, i) => visit(def.items, v, `${path}/${i}`));
    else if (value && typeof value === 'object') {
      const props = { ...(def?.properties ?? {}) };
      for (const part of def?.allOf ?? []) {
        const d = part.$ref ? schema.$defs[part.$ref.split('/').pop()] : part;
        Object.assign(props, d?.properties ?? {});
      }
      for (const [k, v] of Object.entries(value)) if (props[k]) visit(props[k], v, `${path}/${k}`);
    }
  };
  for (const [k, v] of Object.entries(content)) {
    if (k === 'sections') {
      (v ?? []).forEach((s, i) => {
        if (s?.enabled === false) return;
        visit(schema.$defs[s?.type], s, `/sections/${i}`);
      });
    } else if (schema.properties[k]) visit(schema.properties[k], v, `/${k}`);
  }
  return out;
}
