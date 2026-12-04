// Registro dei template Unfold.
export { madreperla } from './madreperla/index.js';
export { madreperlaStd } from './madreperla/std.js';
export { madreperlaPopup } from './madreperla/popup.template.js';
export { santorini } from './santorini/index.js';
export { zagara } from './zagara/index.js';
export { zagaraStd } from './zagara/std.js';
export { zagaraPopup } from './zagara/popup.template.js';
export { renderClosingDocument, renderDocument, safeJson } from './core/document.js';
export { sampleContent } from './core/samples.js';
export { createValidator, sectionCatalog, sectionTiers, tierAllows, TIER_LIMITS, missingTranslations } from './core/schema.js';
export { createDraft, moveDay, setDayCount, setLanguages, syncDerived, mainDay, zonedIso, addDays, initials } from './core/draft.js';
export { LOCALES, isLocalizedValue, pickText, resolveLanguage } from './core/l10n.js';

import { madreperla } from './madreperla/index.js';
import { madreperlaStd } from './madreperla/std.js';
import { madreperlaPopup } from './madreperla/popup.template.js';
import { santorini } from './santorini/index.js';
import { zagara } from './zagara/index.js';
import { zagaraStd } from './zagara/std.js';
import { zagaraPopup } from './zagara/popup.template.js';

/** Tutti i template, per id. Aggiungere un template = aggiungerlo qui. */
export const templates = { [madreperla.id]: madreperla, [madreperlaStd.id]: madreperlaStd, [madreperlaPopup.id]: madreperlaPopup, [santorini.id]: santorini, [zagara.id]: zagara, [zagaraStd.id]: zagaraStd, [zagaraPopup.id]: zagaraPopup };

export function getTemplate(id) {
  return Object.hasOwn(templates, id) ? templates[id] : null;
}
