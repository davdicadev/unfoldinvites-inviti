// Aiuto AI per i testi: quali testi di una sezione l'assistente può proporre.
// Nessuna dipendenza dal server: si usa nell'editor e nell'azione sul server.

import type { InvitationContent, JsonSchema } from "@unfold/templates";
import { localizedFields, setTranslation, type LocalizedField } from "./localized";

/** Richieste per invito (decisione del 20/12/2026). */
export const WRITING_LIMIT_DRAFT = 10;
export const WRITING_LIMIT_UNLOCKED = 30;

/** Campi generali che si modificano dalla sezione: la copertina porta con sé busta ed evento. */
const SECTION_GROUPS: Record<string, string[]> = { cover: ["envelope", "event"] };

/** Le descrizioni delle foto non si scrivono così: le scrivono gli sposi guardando la foto. */
const skip = (f: LocalizedField) => /\/photos\/\d+\/alt$/.test(f.path);

/** I testi (nella lingua principale) che l'assistente può scrivere per la sezione `index`. */
export function writableFields(content: InvitationContent, schema: JsonSchema, index: number): LocalizedField[] {
  const section = (content.sections as { type: string; enabled?: boolean }[])[index];
  if (!section || section.enabled === false) return [];
  const other = content.languages.find((l) => l !== content.languages[0]) ?? "en";
  const groups = SECTION_GROUPS[section.type] ?? [];
  return localizedFields(content, schema, other, { includeEmpty: true }).filter(
    (f) => !skip(f) && (f.section === index || (f.section === null && groups.includes(f.group))),
  );
}

const parts = (path: string) => path.split("/").slice(1).map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));

/**
 * Scrive un testo nella lingua principale (le traduzioni restano come sono). Con una sola
 * lingua il testo resta una stringa semplice, come lo scrive l'editor.
 */
export function setPrimaryText(content: InvitationContent, path: string, text: string): InvitationContent {
  if (content.languages.length > 1) return setTranslation(content, path, content.languages[0], text);
  const keys = parts(path);
  const write = (node: unknown, i: number): unknown => {
    if (i === keys.length) return text;
    const k = keys[i];
    if (Array.isArray(node)) return node.map((x, j) => (String(j) === k ? write(x, i + 1) : x));
    const o = (node ?? {}) as Record<string, unknown>;
    return { ...o, [k]: write(o[k], i + 1) };
  };
  return write(content, 0) as InvitationContent;
}

/**
 * "Cancella testi segnaposto": i testi della sezione `index` ancora uguali all'esempio del modello (non
 * le descrizioni delle foto, non i nomi né i dati dell'evento della copertina, mai i testi degli sposi).
 */
export function clearableFields(content: InvitationContent, schema: JsonSchema, index: number, examples: Set<string>): LocalizedField[] {
  return writableFields(content, schema, index).filter((f) => f.section === index && examples.has(f.source.trim()));
}

/**
 * Toglie i testi indicati, in tutte le lingue: un segnaposto tradotto è ancora un segnaposto.
 * Un campo obbligatorio rimasto vuoto blocca solo la pubblicazione, non il salvataggio.
 */
export function clearTexts(content: InvitationContent, paths: string[]): InvitationContent {
  return paths.reduce((acc, path) => {
    const keys = parts(path);
    const drop = (node: unknown, i: number): unknown => {
      const k = keys[i];
      if (Array.isArray(node)) return node.map((x, j) => (String(j) === k ? drop(x, i + 1) : x));
      if (!node || typeof node !== "object") return node;
      const o = { ...(node as Record<string, unknown>) };
      if (i === keys.length - 1) delete o[k];
      else o[k] = drop(o[k], i + 1);
      return o;
    };
    return drop(acc, 0) as InvitationContent;
  }, content);
}
