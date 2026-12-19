// "Si comincia" (D4-Inizia): controllo dei dati e contenuti della nuova bozza.
// Funzioni pure, usate dalla server action e dai test.
import { createDraft, createValidator, sectionTiers, type InvitationContent, type Locale, type TemplateDefinition } from "@unfold/templates";

import { completeOnlyChoices, MAX_YEARS_AHEAD, NAME_MAX, PLACE_MAX, todayInRome, type StartErrors, type StartInput } from "./start-rules";

export * from "./start-rules";

const CITY_MAX = 24;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(v: string): boolean {
  if (!DATE_RE.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Legge e controlla i dati del modulo. Non si fida di nulla: arriva dal browser. */
export function parseStartInput(form: FormData, publishedTemplates: string[], now = new Date()): { input?: StartInput; errors: StartErrors } {
  const text = (k: string) => String(form.get(k) ?? "").replace(/\s+/g, " ").trim();
  const errors: StartErrors = {};

  const templateId = text("templateId");
  if (!publishedTemplates.includes(templateId)) errors.templateId = "required";

  const tierRaw = text("tier");
  const tier = tierRaw === "essential" || tierRaw === "complete" ? tierRaw : null;
  if (!tier) errors.tier = "required";

  const partner1 = text("partner1");
  const partner2 = text("partner2");
  for (const [k, v] of [["partner1", partner1], ["partner2", partner2]] as const) {
    if (!v) errors[k] = "required";
    else if ([...v].length > NAME_MAX) errors[k] = "tooLong";
  }

  const date = text("date");
  const today = todayInRome(now);
  const limit = `${Number(today.slice(0, 4)) + MAX_YEARS_AHEAD}${today.slice(4)}`;
  if (!date) errors.date = "required";
  else if (!isRealDate(date)) errors.date = "dateInvalid";
  else if (date < today) errors.date = "datePast";
  else if (date > limit) errors.date = "dateFar";

  const place = text("place");
  if (!place) errors.place = "required";
  else if ([...place].length > PLACE_MAX) errors.place = "tooLong";

  const dayCountRaw = Number(text("dayCount"));
  const dayCount = dayCountRaw === 1 || dayCountRaw === 2 || dayCountRaw === 3 ? dayCountRaw : null;
  if (!dayCount) errors.dayCount = "invalid";

  // L'italiano è sempre la lingua principale; nell'MVP l'unica aggiunta è l'inglese.
  const languages: Locale[] = form.getAll("languages").map(String).includes("en") ? ["it", "en"] : ["it"];

  if (tier === "essential" && dayCount) {
    const extra = completeOnlyChoices({ dayCount, languages });
    if (extra.includes("days")) errors.dayCount = "needsComplete";
    if (extra.includes("languages")) errors.languages = "needsComplete";
  }

  if (Object.keys(errors).length || !tier || !dayCount) return { errors };
  return { input: { templateId, tier, partner1, partner2, date, place, dayCount, languages }, errors };
}

const DAY_LABELS = {
  it: { before: "Welcome party", main: "Il grande giorno", after: "Brunch" },
  en: { before: "Welcome party", main: "The big day", after: "Brunch" },
} as const;

/** Contenuti della nuova bozza: i contenuti d'esempio del template con i dati degli sposi. */
export function buildDraftContent(template: TemplateDefinition, input: StartInput): InvitationContent {
  const tiers = sectionTiers(template.schema);
  const label = (k: "before" | "main" | "after") =>
    input.languages.length > 1 ? { it: DAY_LABELS.it[k], en: DAY_LABELS.en[k] } : DAY_LABELS.it[k];

  const content = createDraft(template, {
    partner1: input.partner1,
    partner2: input.partner2,
    mainDate: input.date,
    dayCount: input.dayCount,
    languages: input.languages,
    tier: input.tier,
    labels: { before: label("before"), main: label("main"), after: label("after") },
    completeOnly: Object.entries(tiers).filter(([, t]) => t === "complete").map(([type]) => type),
  });

  // "Bellagio, Lago di Como" → "Bellagio · Lago di Como" (riga sotto la data), città "Bellagio".
  const [city, ...rest] = input.place.split(",").map((p) => p.trim()).filter(Boolean);
  const place = [city, ...rest].join(" · ");
  const event = (content.event ?? {}) as Record<string, unknown>;
  content.event = { ...event, place: [...place].slice(0, PLACE_MAX).join(""), city: [...city].slice(0, CITY_MAX).join("") };
  return content;
}

/** Errori di schema della bozza appena creata (dovrebbero essere zero). */
export function draftSchemaErrors(template: TemplateDefinition, content: InvitationContent) {
  return createValidator(template.schema)(content).errors;
}
