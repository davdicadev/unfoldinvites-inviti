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
export { validatorFromCompiled, validatorSchemas, sectionCatalog, sectionTiers, tierAllows, TIER_LIMITS, missingTranslations } from './core/schema.js';
export { createValidator } from './core/compile.js';
export { templates, getTemplate } from './registry.js';
export { validatorFor } from './generated/validators/index.js';
export { createDraft, moveDay, setDayCount, setLanguages, syncDerived, mainDay, zonedIso, addDays, initials } from './core/draft.js';
export { LOCALES, isLocalizedValue, pickText, resolveLanguage } from './core/l10n.js';
export { TRAVEL_ICONS } from './core/icons.js';
export { INCLUDED_PRODUCTS, includedTemplate, includedDraft } from './core/included.js';
export { switchTemplate } from './core/switch.js';
