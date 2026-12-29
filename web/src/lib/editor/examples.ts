// Testi d'esempio del modello: nell'editor si vedono in grigio, come suggerimento, finché gli
// sposi non scrivono i loro. Nessuna dipendenza dal server.

import type { InvitationContent, TemplateDefinition } from "@unfold/templates";

/** Tutte le stringhe di un valore, in tutte le lingue. */
function strings(value: unknown, out: Set<string>): Set<string> {
  if (typeof value === "string") {
    const s = value.trim();
    if (s.length > 2 && !s.startsWith("assets/")) out.add(s);
  } else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

/** I testi delle sezioni d'esempio (non i nomi, le date e gli altri dati della coppia). */
export function exampleTexts(template: Pick<TemplateDefinition, "demo">): string[] {
  return [...strings(template.demo.sections, new Set())];
}

// Titoli, etichette e frasi d'apertura vanno bene a ogni coppia. Questi campi invece raccontano
// fatti (luoghi, alberghi, coordinate bancarie, la storia): restare all'esempio è quasi sempre una svista.
const FACTS = new Set(["text", "lead", "venue", "address", "place", "items", "q", "a", "iban", "ibanHolder", "listUrl", "mapsQuery"]);

function hasExampleFact(value: unknown, examples: Set<string>, inFact = false): boolean {
  if (typeof value === "string") return inFact && examples.has(value.trim());
  if (Array.isArray(value)) return value.some((v) => hasExampleFact(v, examples, inFact));
  if (!value || typeof value !== "object") return false;
  return Object.entries(value).some(([k, v]) => {
    if (k === "src") return typeof v === "string" && v.startsWith("assets/");
    if (["type", "icon", "alt", "time", "start", "day", "id"].includes(k)) return false;
    // Dentro un elenco conta il testo, non il titolo ("Cerimonia", "Dove dormire").
    if (["title", "label", "eyebrow"].includes(k)) return false;
    return hasExampleFact(v, examples, inFact || FACTS.has(k));
  });
}

/** I tipi delle sezioni visibili che hanno ancora testi o foto d'esempio. */
export function sectionsWithExamples(content: InvitationContent, template: Pick<TemplateDefinition, "demo">): string[] {
  const examples = new Set(exampleTexts(template));
  const sections = content.sections as Array<{ type: string; enabled?: boolean }>;
  return [...new Set(sections.filter((s) => s.enabled !== false && hasExampleFact(s, examples)).map((s) => s.type))];
}
