// Lettura dello schema di un template: catalogo delle sezioni, validazione dei
// contenuti e controllo di completezza. Tutto si ricava dallo schema JSON, così
// un nuovo template non richiede modifiche al wizard.

import { TIER_LIMITS } from './tiers.js';

export { TIER_LIMITS };

const TIER_RANK = { essential: 1, complete: 2 };

/** Le sezioni che il template supporta, con le indicazioni x-* per il wizard. */
export function sectionCatalog(schema) {
  const refs = schema.properties.sections.items.oneOf.map((r) => r.$ref.split('/').pop());
  return refs.map((type) => {
    const def = schema.$defs[type];
    return {
      type,
      label: def['x-label'] ?? type,
      tier: def['x-tier'] ?? 'essential',
      repeatable: def['x-repeatable'] === true || type === 'free',
      fixed: type === 'cover' ? 'first' : type === 'closing' ? 'last' : null,
      dayBound: ['welcome', 'ceremony', 'schedule'].includes(type),
    };
  });
}

export function sectionTiers(schema) {
  return Object.fromEntries(sectionCatalog(schema).map((s) => [s.type, s.tier]));
}

export function tierAllows(tier, required) {
  return (TIER_RANK[tier] ?? 0) >= (TIER_RANK[required] ?? 1);
}


/**
 * Gli schemi da compilare per un template: la radice (con le sezioni ridotte al solo tipo)
 * e una per sezione, che punta alla definizione nella radice. Le sezioni si validano una per
 * una con la loro definizione (e non con il oneOf dello schema), così gli errori puntano al
 * campo giusto. Servono sia alla compilazione al volo (test, Node) sia a quella fatta in
 * anticipo (tools/build-validators.mjs) per Cloudflare Workers, dove generare codice è vietato.
 */
export function validatorSchemas(schema) {
  const root = structuredClone(schema);
  root.properties.sections = { type: 'array', items: { type: 'object', required: ['type'], properties: { type: { type: 'string' } } } };
  const sections = {};
  for (const { type } of sectionCatalog(schema)) {
    sections[type] = { $id: `urn:unfold:${schema.$id}:section:${type}`, $ref: `${schema.$id}#/$defs/${type}` };
  }
  return { root, sections };
}

/**
 * Validatore di un template a partire dalle funzioni già compilate
 * ({ root, sections: { tipo: funzione } }).
 */
export function validatorFromCompiled(schema, { root: validateRoot, sections: sectionValidators }) {
  /**
   * @returns {{ errors: Issue[], missing: Issue[] }}
   *   errors: valori non validi (bloccano il salvataggio)
   *   missing: informazioni che mancano (bloccano solo la pubblicazione)
   */
  return function validate(content) {
    const issues = [];
    const push = (path, e) => issues.push(toIssue(path, e));

    if (!validateRoot(content)) for (const e of validateRoot.errors) push('', e);
    (content?.sections ?? []).forEach((s, i) => {
      const v = sectionValidators[s?.type];
      if (!v) {
        issues.push({ path: `/sections/${i}/type`, kind: 'invalid', code: 'unknownSection', message: `Sezione sconosciuta: ${s?.type}` });
        return;
      }
      if (!v(s)) for (const e of v.errors) push(`/sections/${i}`, e);
    });
    for (const issue of businessRules(schema, content)) issues.push(issue);

    // anyOf dei testi traducibili produce errori doppi: ne teniamo uno per percorso.
    const seen = new Set();
    const unique = issues.filter((x) => {
      const key = `${x.kind}|${x.path}|${x.code}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return {
      errors: unique.filter((x) => x.kind === 'invalid'),
      missing: unique.filter((x) => x.kind === 'missing'),
    };
  };
}

/** @typedef {{ path: string, kind: 'invalid' | 'missing', code: string, message: string }} Issue */

function toIssue(prefix, e) {
  if (e.keyword === 'required') {
    return { path: `${prefix}${e.instancePath}/${e.params.missingProperty}`, kind: 'missing', code: 'required', message: 'Campo obbligatorio' };
  }
  if (e.keyword === 'minItems') {
    return { path: `${prefix}${e.instancePath}`, kind: 'missing', code: 'minItems', message: `Servono almeno ${e.params.limit} elementi` };
  }
  const anyOfText = e.keyword === 'anyOf' || e.keyword === 'type' || e.keyword === 'propertyNames' || e.keyword === 'minProperties';
  return {
    path: `${prefix}${e.instancePath}`,
    kind: 'invalid',
    code: anyOfText ? 'type' : e.keyword,
    message: e.message ?? 'Valore non valido',
  };
}

/** Regole di prodotto che lo schema JSON non esprime da solo. */
function businessRules(schema, content) {
  const out = [];
  if (!content || typeof content !== 'object') return out;
  const tier = content.tier ?? 'complete';
  const tiers = sectionTiers(schema);

  const langs = content.languages ?? [];
  const maxLangs = TIER_LIMITS[tier]?.languages ?? 1;
  if (langs.length > maxLangs) {
    out.push({ path: '/languages', kind: 'invalid', code: 'tierLanguages', message: `La versione ${tier} permette al massimo ${maxLangs} lingua/e` });
  }

  const days = content.days ?? [];
  const mains = days.filter((d) => d.main);
  if (days.length > 0 && mains.length !== 1) {
    out.push({ path: '/days', kind: 'missing', code: 'mainDay', message: 'Indicate quale è il grande giorno' });
  }
  const ids = new Set(days.map((d) => d.id));
  if (ids.size !== days.length) out.push({ path: '/days', kind: 'invalid', code: 'duplicateDay', message: 'Due giorni hanno lo stesso identificativo' });
  const dates = days.map((d) => d.date).filter(Boolean);
  if (new Set(dates).size !== dates.length) out.push({ path: '/days', kind: 'invalid', code: 'duplicateDate', message: 'Due giorni hanno la stessa data' });

  const sections = content.sections ?? [];
  sections.forEach((s, i) => {
    if (s?.day && !ids.has(s.day)) {
      out.push({ path: `/sections/${i}/day`, kind: 'invalid', code: 'unknownDay', message: 'La sezione è legata a un giorno che non esiste' });
    }
    if (s?.enabled !== false && !tierAllows(tier, tiers[s?.type])) {
      out.push({ path: `/sections/${i}`, kind: 'invalid', code: 'tierSection', message: 'Questa sezione è inclusa solo nella versione Complete' });
    }
  });
  const enabled = sections.filter((s) => s?.enabled !== false);
  if (enabled.length && enabled[0].type !== 'cover') {
    out.push({ path: '/sections', kind: 'invalid', code: 'coverFirst', message: 'La copertina deve essere la prima sezione' });
  }
  const closingAt = enabled.findIndex((s) => s.type === 'closing');
  if (closingAt !== -1 && closingAt !== enabled.length - 1) {
    out.push({ path: '/sections', kind: 'invalid', code: 'closingLast', message: 'La chiusura deve essere l\'ultima sezione' });
  }
  return out;
}

export { missingTranslations } from './translations.js';
