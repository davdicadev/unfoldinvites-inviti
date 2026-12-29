// Parte leggera del pacchetto, usabile anche nel browser (wizard):
// operazioni sulle bozze e lingue, senza la composizione HTML né gli asset.
export { addDays, initials, mainDay, moveDay, setDayCount, setLanguages, syncDerived, zonedIso } from './core/draft.js';
export { isLocalizedValue, LOCALES, pickText, RTL } from './core/l10n.js';
export { missingTranslations } from './core/translations.js';
export { cropRules } from './core/photo.js';
export { isSimpleRsvp, SIMPLE_RSVP_PEOPLE, TIER_LIMITS } from './core/tiers.js';
