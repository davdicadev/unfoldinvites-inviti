// Tutti i testi traducibili di un invito, letti dallo schema del template (x-localized).
// Serve al passo Lingue (traduzione a mano) e alla traduzione automatica sul server.
// Nessuna dipendenza dal server: si usa anche nel browser.

import type { InvitationContent, JsonSchema, Locale } from "@unfold/templates";

type Node = JsonSchema;

export type LocalizedField = {
  /** Percorso JSON Pointer nei contenuti, es. /sections/3/text */
  path: string;
  /** Indice della sezione (null per i campi generali: giorni, evento…) */
  section: number | null;
  /** Prima parte del percorso fuori dalle sezioni (days, event, rsvp…) */
  group: string;
  label: string;
  maxLength?: number;
  multiline: boolean;
  /** Testo nella lingua principale e traduzione attuale ("" se manca) */
  source: string;
  target: string;
};

const ref = (schema: JsonSchema, n: Node | undefined): Node | undefined => (n?.$ref ? schema.$defs?.[String(n.$ref).split("/").pop()!] : n);

function propsOf(schema: JsonSchema, def: Node | undefined): Record<string, Node> {
  const d = ref(schema, def);
  const props: Record<string, Node> = { ...(d?.properties ?? {}) };
  for (const part of d?.allOf ?? []) Object.assign(props, ref(schema, part)?.properties ?? {});
  return props;
}

function textOf(value: unknown, lang: Locale, primary: Locale): string {
  if (typeof value === "string") return lang === primary ? value : "";
  if (value && typeof value === "object") return String((value as Record<string, unknown>)[lang] ?? "");
  return "";
}

export function localizedFields(content: InvitationContent, schema: JsonSchema, target: Locale = "en", options: { includeEmpty?: boolean } = {}): LocalizedField[] {
  const primary = content.languages[0];
  const out: LocalizedField[] = [];
  const visit = (raw: Node | undefined, value: unknown, path: string, section: number | null, group: string, label?: string) => {
    if (value == null || !raw) return;
    const def = ref(schema, raw) ?? raw;
    if (raw["x-localized"] || def["x-localized"]) {
      const source = textOf(value, primary, primary);
      if (!source.trim() && !options.includeEmpty) return;
      const base = (def.anyOf ?? raw.anyOf ?? []).find((x: Node) => x.type === "string") ?? def;
      const maxLength: number | undefined = base.maxLength;
      out.push({
        path,
        section,
        group,
        label: raw["x-label"] ?? def["x-label"] ?? label ?? path.split("/").pop()!,
        maxLength,
        multiline: (raw["x-widget"] ?? def["x-widget"]) === "textarea" || (maxLength ?? 0) > 120,
        source,
        target: textOf(value, target, primary),
      });
      return;
    }
    if (Array.isArray(value)) {
      const items = def.items ?? raw.items;
      if (items) value.forEach((v, i) => visit(items, v, `${path}/${i}`, section, group, raw["x-label"] ?? def["x-label"]));
      return;
    }
    if (typeof value === "object") {
      const alternatives: Node[] = def.oneOf ?? def.anyOf ?? [];
      const objectDef = alternatives.find((a) => (ref(schema, a) ?? a).type === "object" || ref(schema, a)?.properties) ?? def;
      const props = propsOf(schema, objectDef);
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) if (props[k]) visit(props[k], v, `${path}/${k}`, section, group);
    }
  };
  for (const [k, v] of Object.entries(content)) {
    if (k === "sections") {
      ((v as { type: string; enabled?: boolean }[]) ?? []).forEach((s, i) => {
        if (s?.enabled === false) return;
        visit(schema.$defs?.[s.type], s, `/sections/${i}`, i, "sections");
      });
    } else if (schema.properties?.[k]) visit(schema.properties[k], v, `/${k}`, null, k);
  }
  return out;
}

const parts = (path: string) => path.split("/").slice(1).map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));

/** Scrive la traduzione di un testo (gli altri testi e lingue restano come sono). */
export function setTranslation(content: InvitationContent, path: string, lang: Locale, text: string): InvitationContent {
  const primary = content.languages[0];
  const keys = parts(path);
  const write = (node: unknown, i: number): unknown => {
    if (i === keys.length) {
      const obj: Record<string, string> = typeof node === "string" ? { [primary]: node } : { ...((node as Record<string, string>) ?? {}) };
      if (text) obj[lang] = text;
      else delete obj[lang];
      return obj;
    }
    const k = keys[i];
    if (Array.isArray(node)) return node.map((x, j) => (String(j) === k ? write(x, i + 1) : x));
    const o = (node ?? {}) as Record<string, unknown>;
    return { ...o, [k]: write(o[k], i + 1) };
  };
  return write(content, 0) as InvitationContent;
}
