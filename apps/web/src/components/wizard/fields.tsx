"use client";

// Campi del wizard generati dallo schema JSON del template.
// Ogni tipo di nodo dello schema (testo traducibile, data, elenco, foto…) ha il
// suo widget: aggiungere un template non richiede di toccare questo file.

import { useId, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { isLocalizedValue, zonedIso, type Locale } from "@unfold/templates/client";
import type { JsonSchema } from "@unfold/templates";
import { useWizard } from "./WizardContext";
import { photoUrl } from "./media";

type Node = JsonSchema;
const HIDDEN = new Set(["type", "id", "enabled", "day"]);

/** Segue i $ref e unisce allOf: restituisce un nodo con properties e required. */
export function resolveNode(schema: JsonSchema, node: Node | undefined): Node {
  if (!node) return {};
  let n: Node = node;
  const seen = new Set<string>();
  while (n.$ref && !seen.has(n.$ref)) {
    seen.add(n.$ref);
    const { $ref, ...rest } = n;
    n = { ...schema.$defs[$ref.split("/").pop()!], ...rest };
  }
  if (Array.isArray(n.allOf)) {
    const merged: Node = { ...n, properties: {}, required: [...(n.required ?? [])] };
    for (const part of n.allOf) {
      const p = resolveNode(schema, part);
      Object.assign(merged.properties, p.properties ?? {});
      merged.required.push(...(p.required ?? []));
    }
    Object.assign(merged.properties, n.properties ?? {});
    delete merged.allOf;
    return merged;
  }
  return n;
}

/** Il tipo "di base" di un testo traducibile (dentro anyOf). */
function textBase(n: Node): Node {
  return n.anyOf?.find((x: Node) => x.type === "string") ?? n;
}

export function isPhotoNode(schema: JsonSchema, node: Node): boolean {
  const n = resolveNode(schema, node);
  return !!n.properties?.src && resolveNode(schema, n.properties.src)["x-widget"] === "photo-upload";
}

function labelOf(node: Node, raw: Node, name: string): string {
  return raw["x-label"] ?? node["x-label"] ?? name;
}

// ---------------------------------------------------------------------------

export function ObjectFields(props: {
  node: Node;
  value: Record<string, unknown> | undefined;
  onChange: (v: Record<string, unknown>) => void;
  path: string;
  skip?: string[];
}) {
  const { schema } = useWizard();
  const t = useTranslations("wizard");
  const n = resolveNode(schema, props.node);
  const value = props.value ?? {};
  const entries = Object.entries<Node>(n.properties ?? {}).filter(
    ([k, v]) => !HIDDEN.has(k) && !(props.skip ?? []).includes(k) && !v["x-derived"] && !resolveNode(schema, v)["x-derived"] && !("const" in v),
  );
  const isAdvanced = (raw: Node) => raw["x-advanced"] || resolveNode(schema, raw)["x-advanced"];
  const main = entries.filter(([, v]) => !isAdvanced(v));
  const advanced = entries.filter(([, v]) => isAdvanced(v));
  const set = (k: string) => (v: unknown) => {
    const next = { ...value };
    if (v === undefined || v === "") delete next[k];
    else next[k] = v;
    props.onChange(next);
  };
  const render = ([k, raw]: [string, Node]) => (
    <Field key={k} name={k} raw={raw} value={value[k]} onChange={set(k)} path={`${props.path}/${k}`} required={(n.required ?? []).includes(k)} />
  );
  return (
    <div className="fields">
      {main.map(render)}
      {advanced.length ? (
        <details className="more">
          <summary>{t("moreOptions")}</summary>
          <div className="fields">{advanced.map(render)}</div>
        </details>
      ) : null}
    </div>
  );
}

export function Field(props: { name: string; raw: Node; value: unknown; onChange: (v: unknown) => void; path: string; required?: boolean }) {
  const { schema, invalidPaths } = useWizard();
  const n = resolveNode(schema, props.raw);
  const label = labelOf(n, props.raw, props.name);
  const invalid = invalidPaths.some((p) => p === props.path || p.startsWith(`${props.path}/`));
  const common = { label, path: props.path, invalid, note: n["x-note"] as string | undefined };

  if (n["x-localized"]) {
    return <LocalizedField {...common} node={n} value={props.value} onChange={props.onChange} placeholder={n["x-placeholder"] ?? props.raw["x-placeholder"]} />;
  }
  const types: string[] = Array.isArray(n.type) ? n.type : [n.type];
  if (types.includes("array")) return <ArrayField {...common} node={n} value={props.value as unknown[] | undefined} onChange={props.onChange} />;
  if (types.includes("object") || n.properties) {
    if (isPhotoNode(schema, n)) return <PhotoSlot {...common} node={n} value={props.value as Record<string, unknown> | null} onChange={props.onChange} />;
    return (
      <fieldset className="group">
        <legend>{label}</legend>
        <ObjectFields node={n} value={props.value as Record<string, unknown>} onChange={props.onChange} path={props.path} />
      </fieldset>
    );
  }
  if (types.includes("boolean")) return <SwitchField {...common} value={!!props.value} onChange={props.onChange} />;
  if (n.enum) return <SelectField {...common} options={n.enum} value={props.value as string} onChange={props.onChange} />;
  if (types.includes("integer") || types.includes("number")) {
    return <InputField {...common} type="number" min={n.minimum} max={n.maximum} value={props.value == null ? "" : String(props.value)}
      onChange={(v) => props.onChange(v === "" ? undefined : Number(v))} />;
  }
  if (n["x-widget"] === "photo-upload") return null;
  if (n.format === "date-time") return <DateTimeField {...common} value={props.value as string} onChange={props.onChange} />;
  if (n.format === "date") return <InputField {...common} type="date" value={(props.value as string) ?? ""} onChange={props.onChange} />;
  if (n["x-widget"] === "color") return <InputField {...common} type="color" value={(props.value as string) ?? "#ffffff"} onChange={(v) => props.onChange(v.toUpperCase())} />;
  if (n.pattern === "^([01]\\d|2[0-3]):[0-5]\\d$" || props.name === "time") return <InputField {...common} type="time" value={(props.value as string) ?? ""} onChange={props.onChange} />;
  if (n.format === "uri") return <InputField {...common} type="url" value={(props.value as string) ?? ""} onChange={props.onChange} />;
  const multiline = n["x-widget"] === "textarea" || (n.maxLength ?? 0) > 120;
  return <InputField {...common} multiline={multiline} maxLength={n.maxLength} value={(props.value as string) ?? ""} onChange={props.onChange} placeholder={n["x-placeholder"]} />;
}

// ---------------------------------------------------------------------------
// Widget
// ---------------------------------------------------------------------------

function Wrap({ label, note, invalid, htmlFor, children, extra }: { label: string; note?: string; invalid?: boolean; htmlFor: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <div className={`field${invalid ? " is-invalid" : ""}`}>
      <label className="field__label" htmlFor={htmlFor}>{label}{extra}</label>
      {children}
      {note ? <p className="field__note">{note}</p> : null}
    </div>
  );
}

function InputField(p: {
  label: string; note?: string; invalid?: boolean; path: string; value: string; onChange: (v: string) => void;
  type?: string; multiline?: boolean; maxLength?: number; min?: number; max?: number; placeholder?: string; lang?: string;
}) {
  const id = useId();
  const attrs = {
    id, className: `input${p.multiline ? " input--area" : ""}${p.type === "color" ? " input--color" : ""}`, value: p.value,
    maxLength: p.maxLength, placeholder: p.placeholder, lang: p.lang, "aria-invalid": p.invalid || undefined, "data-path": p.path,
  };
  return (
    <Wrap label={p.label} note={p.note} invalid={p.invalid} htmlFor={id}>
      {p.multiline ? (
        <textarea {...attrs} rows={4} onChange={(e) => p.onChange(e.target.value)} />
      ) : (
        <input {...attrs} type={p.type ?? "text"} min={p.min} max={p.max} onChange={(e) => p.onChange(e.target.value)} />
      )}
    </Wrap>
  );
}

/** Testo nella lingua che si sta scrivendo; con più lingue si salva come { it, en }. */
function LocalizedField(p: { label: string; note?: string; invalid?: boolean; path: string; node: Node; value: unknown; onChange: (v: unknown) => void; placeholder?: string }) {
  const { content, activeLang } = useWizard();
  const langs = content.languages;
  const primary = langs[0];
  const base = textBase(p.node);
  const obj: Partial<Record<Locale, string>> = isLocalizedValue(p.value)
    ? (p.value as Partial<Record<Locale, string>>)
    : typeof p.value === "string" ? { [primary]: p.value } : {};
  const current = obj[activeLang] ?? "";
  const hint = activeLang !== primary ? obj[primary] : p.placeholder;
  const write = (v: string) => {
    if (langs.length === 1) return p.onChange(v || undefined);
    const next = { ...obj, [activeLang]: v };
    for (const k of Object.keys(next) as Locale[]) if (!next[k]) delete next[k];
    p.onChange(Object.keys(next).length ? next : undefined);
  };
  const multiline = p.node["x-widget"] === "textarea" || (base.maxLength ?? 0) > 120;
  return (
    <InputField label={langs.length > 1 ? `${p.label} · ${activeLang.toUpperCase()}` : p.label} note={p.note} invalid={p.invalid} path={p.path}
      value={current} onChange={write} multiline={multiline} maxLength={base.maxLength} placeholder={hint} lang={activeLang} />
  );
}

function SwitchField(p: { label: string; path: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="field field--row">
      <span className="field__label">{p.label}</span>
      <button type="button" role="switch" aria-checked={p.value} aria-label={p.label} className="switch" data-path={p.path} onClick={() => p.onChange(!p.value)} />
    </div>
  );
}

function SelectField(p: { label: string; note?: string; invalid?: boolean; path: string; options: string[]; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <Wrap label={p.label} note={p.note} invalid={p.invalid} htmlFor={id}>
      <select id={id} className="input" value={p.value ?? ""} data-path={p.path} onChange={(e) => p.onChange(e.target.value)}>
        {p.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </Wrap>
  );
}

/** Data e ora nel fuso dell'invito, salvate con lo scostamento giusto (+01:00 / +02:00). */
function DateTimeField(p: { label: string; note?: string; invalid?: boolean; path: string; value: string; onChange: (v: string) => void }) {
  const { content } = useWizard();
  const tz = (content.meta?.timeZone as string) ?? "Europe/Rome";
  const local = typeof p.value === "string" ? p.value.slice(0, 16) : "";
  return (
    <InputField label={p.label} note={p.note} invalid={p.invalid} path={p.path} type="datetime-local" value={local}
      onChange={(v) => { if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) p.onChange(zonedIso(v.slice(0, 10), v.slice(11, 16), tz)); }} />
  );
}

function ArrayField(p: { label: string; note?: string; invalid?: boolean; path: string; node: Node; value: unknown[] | undefined; onChange: (v: unknown[]) => void }) {
  const { schema } = useWizard();
  const t = useTranslations("wizard");
  const items = p.value ?? [];
  const itemNode = resolveNode(schema, p.node.items);
  const max = p.node.maxItems ?? 50;
  const min = p.node.minItems ?? 0;
  const photo = isPhotoNode(schema, itemNode);
  const set = (i: number, v: unknown) => p.onChange(items.map((x, j) => (j === i ? v : x)));
  const move = (i: number, d: number) => {
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    p.onChange(next);
  };
  const empty = itemNode.type === "object" || itemNode.properties ? {} : "";
  return (
    <fieldset className={`group list${p.invalid ? " is-invalid" : ""}`}>
      <legend>{p.label}</legend>
      <ol className="list__items">
        {items.map((item, i) => (
          <li key={i} className="list__item">
            <div className="list__bar">
              <span className="list__n">{t("itemN", { n: i + 1 })}</span>
              <span className="list__tools">
                <button type="button" className="icon-btn" aria-label={t("moveUp", { name: `${p.label} ${i + 1}` })} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className="icon-btn" aria-label={t("moveDown", { name: `${p.label} ${i + 1}` })} disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
                <button type="button" className="icon-btn" aria-label={`${t("removeItem")} ${p.label} ${i + 1}`} disabled={items.length <= min} onClick={() => p.onChange(items.filter((_, j) => j !== i))}>×</button>
              </span>
            </div>
            {itemNode.type === "object" || itemNode.properties ? (
              photo ? <PhotoSlot label={p.label} path={`${p.path}/${i}`} node={itemNode} value={item as Record<string, unknown>} onChange={(v) => set(i, v)} />
                : <ObjectFields node={itemNode} value={item as Record<string, unknown>} onChange={(v) => set(i, v)} path={`${p.path}/${i}`} />
            ) : (
              <Field name={p.label} raw={p.node.items} value={item} onChange={(v) => set(i, v)} path={`${p.path}/${i}`} />
            )}
          </li>
        ))}
      </ol>
      {items.length < max && !photo ? (
        <button type="button" className="link-serif" onClick={() => p.onChange([...items, empty])}>+ {t("addItem")}</button>
      ) : null}
      {p.note ? <p className="field__note">{p.note}</p> : null}
    </fieldset>
  );
}

/** Foto dentro una pagina: anteprima e descrizione. Il caricamento si fa nel passo Foto. */
export function PhotoSlot(p: { label: string; path: string; node: Node; value: Record<string, unknown> | null; onChange: (v: unknown) => void; invalid?: boolean; note?: string }) {
  const { schema, assetBase } = useWizard();
  const n = resolveNode(schema, p.node);
  const src = typeof p.value?.src === "string" ? p.value.src : null;
  const url = src ? photoUrl(src, assetBase) : null;
  return (
    <div className="photo-slot">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto dell'invito (storage o asset del template)
        <img className="photo-slot__img" src={url} alt="" />
      ) : <div className="photo-slot__img photo-slot__img--empty" aria-hidden="true" />}
      {p.value && n.properties?.alt ? (
        <Field name="alt" raw={n.properties.alt} value={p.value.alt} path={`${p.path}/alt`}
          onChange={(v) => p.onChange({ ...p.value, alt: v })} />
      ) : null}
    </div>
  );
}
