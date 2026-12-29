// Tipi del pacchetto @unfold/templates (il codice è JavaScript con moduli ES).

export type Locale = 'it' | 'en' | 'es' | 'fr' | 'de' | 'pt' | 'nl' | 'ar';
export type Tier = 'essential' | 'complete';
export type LocalizedText = string | Partial<Record<Locale, string>>;

export interface InvitationContent {
  schemaVersion: number;
  template: string;
  tier?: Tier;
  languages: Locale[];
  days: { id: string; date: string; title?: LocalizedText; main?: boolean }[];
  meta: { title?: LocalizedText; description?: LocalizedText; timeZone?: string };
  couple: { partner1: string; partner2: string; monogram?: string };
  sections: ({ type: string; id?: string; enabled?: boolean; day?: string } & Record<string, unknown>)[];
  [key: string]: unknown;
}

export interface JsonSchema { [key: string]: any }

export interface TemplateDefinition {
  id: string;
  version: number;
  product: 'invitation' | 'save_the_date' | 'save_the_date_popup' | 'proposal';
  name: string;
  /** Cartella dei file, se diversa dall'id (template che condividono i file). */
  dir?: string;
  schema: JsonSchema;
  demo: InvitationContent;
  strings: Record<string, Record<string, string>>;
  createContext: (content: object, strings: Record<string, string>) => object;
  renderSections: (ctx: object, opts?: { sectionTiers?: Record<string, string> }) => { id: string; markup: string }[];
  sprite: string;
  /** Anteprima delle icone a scelta (id → SVG autonomo), solo per i template che le usano. */
  icons?: Record<string, string>;
  /** Foto della busta chiusa (percorso nella cartella del template), per la scelta della busta. */
  envelopePreview?: string;
  themeColor?: string;
  stylesheets: string[];
  fonts: string[];
  runtime: string;
  publicDirs: string[];
  publicFiles: string[];
}

export interface Issue { path: string; kind: 'invalid' | 'missing'; code: string; message: string }
export interface SectionInfo { type: string; label: string; tier: Tier; repeatable: boolean; fixed: 'first' | 'last' | null; dayBound: boolean }

export const madreperla: TemplateDefinition;
export const madreperlaStd: TemplateDefinition;
export const madreperlaPopup: TemplateDefinition;
export const santorini: TemplateDefinition;
export const santoriniStd: TemplateDefinition;
export const santoriniPopup: TemplateDefinition;
export const zagara: TemplateDefinition;
export const zagaraStd: TemplateDefinition;
export const zagaraPopup: TemplateDefinition;
export const templates: Record<string, TemplateDefinition>;
export function getTemplate(id: string): TemplateDefinition | null;

export function renderDocument(p: {
  template: TemplateDefinition; content: InvitationContent; lang?: string; assetBase: string; mediaBase?: string | ((path: string) => string) | null;
  open?: boolean; watermark?: string | null; languageHref?: ((lang: string) => string) | null; offline?: boolean;
  brand?: Brand | null;
}): string;
/** Marchio dello studio: logo sulla busta e firma in chiusura. */
export type Brand = { name: string; line?: string | null; logo?: string | null; href?: string | null };
export function safeJson(data: unknown): string;

export function createValidator(schema: JsonSchema): (content: unknown) => { errors: Issue[]; missing: Issue[] };
/** Validatore con il codice generato in anticipo (generated/validators): da usare nell'app. */
export function validatorFor(template: TemplateDefinition): (content: unknown) => { errors: Issue[]; missing: Issue[] };
export function sectionCatalog(schema: JsonSchema): SectionInfo[];
export function localizeSchema(schema: JsonSchema, locale: string): JsonSchema;
export function untranslatedLabels(schema: JsonSchema): string[];
export function sectionTiers(schema: JsonSchema): Record<string, Tier>;
export function tierAllows(tier: Tier, required: Tier): boolean;
export const TIER_LIMITS: Record<Tier, { languages: number }>;
export function missingTranslations(content: InvitationContent, schema: JsonSchema): { path: string; lang: Locale }[];

export const LOCALES: Locale[];
export const TRAVEL_ICONS: readonly string[];
export function isLocalizedValue(value: unknown): boolean;
export function pickText(value: LocalizedText, lang: string, primary: string): string;
export function resolveLanguage<T extends object>(content: T, lang: string): T;

export interface DraftInput {
  partner1: string; partner2: string; mainDate: string; dayCount: number;
  languages: Locale[]; tier?: Tier; labels?: { before?: LocalizedText; main?: LocalizedText; after?: LocalizedText };
  completeOnly?: string[];
}
export function createDraft(template: TemplateDefinition, input: DraftInput): InvitationContent;
export function moveDay(content: InvitationContent, dayId: string, date: string): InvitationContent;
export function setDayCount(content: InvitationContent, count: number, labels?: DraftInput["labels"]): InvitationContent;
export function setLanguages(content: InvitationContent, languages: Locale[]): InvitationContent;
export function syncDerived(content: InvitationContent): InvitationContent;
export function mainDay(content: InvitationContent): InvitationContent["days"][number] | null;
export function zonedIso(date: string, time: string, timeZone?: string): string;
export function addDays(date: string, n: number): string;
export function initials(p1: string, p2: string): string;

export function renderClosingDocument(p: { template: TemplateDefinition; content: InvitationContent; assetBase: string }): string;
export function sampleContent(content: InvitationContent, demo: InvitationContent): { index: number; type: string; photos: boolean; texts: number }[];
/** Cambio busta: gli stessi contenuti in un'altra collezione. "adjusted": sezioni da ricontrollare. */
export function switchTemplate(content: InvitationContent, from: TemplateDefinition, to: TemplateDefinition, validate: (content: unknown) => { errors: Issue[] }): { content: InvitationContent; adjusted: string[] };

/** Save the Date e 3D Pop-Up inclusi nel Complete. */
export const INCLUDED_PRODUCTS: readonly ["save_the_date", "save_the_date_popup"];
export function includedTemplate(templates: Record<string, TemplateDefinition>, invitationTemplate: TemplateDefinition, product: "save_the_date" | "save_the_date_popup"): TemplateDefinition | null;
export function includedDraft(template: TemplateDefinition, invitation: InvitationContent): InvitationContent;
