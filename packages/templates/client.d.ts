export type { InvitationContent, Locale, LocalizedText } from './index.js';
export { addDays, initials, mainDay, moveDay, setDayCount, setLanguages, syncDerived, zonedIso, isLocalizedValue, LOCALES, pickText, missingTranslations, TIER_LIMITS } from './index.js';
export const SIMPLE_RSVP_PEOPLE: number;
export function isSimpleRsvp(content: { tier?: string } | null | undefined): boolean;
export const RTL: Set<string>;
export function cropRules(crop: unknown): Record<string, string> | null;
