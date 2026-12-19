// Regole di "Si comincia" senza il codice dei template: usabili anche nel browser.
import type { Locale, Tier } from "@unfold/templates";

export const NAME_MAX = 18; // schema: calligrafia, oltre 12 caratteri va a capo
export const PLACE_MAX = 40;
/** Si può fissare il matrimonio fino a 3 anni da oggi. */
export const MAX_YEARS_AHEAD = 3;

export type StartInput = {
  templateId: string;
  tier: Tier;
  partner1: string;
  partner2: string;
  date: string; // AAAA-MM-GG
  place: string;
  dayCount: 1 | 2 | 3;
  languages: Locale[];
};

export type StartField = "templateId" | "tier" | "partner1" | "partner2" | "date" | "place" | "dayCount" | "languages";
export type StartErrorCode = "required" | "tooLong" | "dateInvalid" | "datePast" | "dateFar" | "invalid" | "needsComplete";
export type StartErrors = Partial<Record<StartField, StartErrorCode>>;

/** Funzioni che l'Essential non comprende (CLAUDE.md, tabella dei livelli). */
export function completeOnlyChoices(input: Pick<StartInput, "dayCount" | "languages">): Array<"days" | "languages"> {
  const out: Array<"days" | "languages"> = [];
  if (input.dayCount > 1) out.push("days");
  if (input.languages.length > 1) out.push("languages");
  return out;
}

/** Oggi nel fuso degli inviti (Europe/Rome), come AAAA-MM-GG. */
export function todayInRome(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

