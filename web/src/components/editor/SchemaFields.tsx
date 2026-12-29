"use client";

// Campi dell'editor generati dallo schema JSON del template. Ogni tipo di nodo
// (testo traducibile, data e ora, elenco, foto…) ha il suo widget: aggiungere un
// template non richiede di toccare questo file.

import { useId, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { JsonSchema, Locale } from "@unfold/templates";
import { isLocalizedValue, zonedIso } from "@unfold/templates/client";
import { Field as TextField, Icon, Switch } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useEditor } from "./EditorContext";
import { ColorField } from "./ColorField";
import { IconPicker } from "./IconPicker";
import { PlaceSearch } from "./PlaceSearch";
import styles from "./SchemaFields.module.css";

type Node = JsonSchema;
/** Campi gestiti dall'editor stesso, non mostrati come campi. */
const HIDDEN = new Set(["type", "id", "enabled", "day"]);
const TIME_PATTERN = "^([01]\\d|2[0-3]):[0-5]\\d$";

/** Segue i $ref e unisce allOf: restituisce un nodo con properties e required. */
export function resolveNode(schema: JsonSchema, node: Node | undefined): Node {
  if (!node) return {};
  let n: Node = node;
  const seen = new Set<string>();
  while (n.$ref && !seen.has(n.$ref)) {
    seen.add(n.$ref);
    const { $ref, ...rest } = n;
    n = { ...schema.$defs[String($ref).split("/").pop()!], ...rest };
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

function textBase(n: Node): Node {
  return n.anyOf?.find((x: Node) => x.type === "string") ?? n;
}

export function isPhotoNode(schema: JsonSchema, node: Node): boolean {
  const n = resolveNode(schema, node);
  return !!n.properties?.src && resolveNode(schema, n.properties.src)["x-widget"] === "photo-upload";
}

/** Testo nella lingua principale (gli altri si scrivono nel passo Lingue). */
/** Un campo foto: una foto, una foto facoltativa (oneOf con null) o un elenco di foto. */
export function isPhotoField(schema: JsonSchema, node: Node): boolean {
  const n = resolveNode(schema, node);
  if (isPhotoNode(schema, n)) return true;
  if (n.type === "array" && n.items) return isPhotoNode(schema, n.items);
  return ((n.oneOf ?? n.anyOf) as Node[] | undefined)?.some((a) => isPhotoNode(schema, a)) ?? false;
}

export function primaryText(value: unknown, primary: Locale): string {
  if (typeof value === "string") return value;
  if (isLocalizedValue(value)) return (value as Partial<Record<Locale, string>>)[primary] ?? "";
  return "";
}

// ---------------------------------------------------------------------------

export function ObjectFields(props: {
  node: Node;
  value: Record<string, unknown> | undefined;
  onChange: (v: Record<string, unknown>) => void;
  path: string;
  skip?: string[];
}) {
  const { schema } = useEditor();
  const t = useTranslations("editor");
  const n = resolveNode(schema, props.node);
  const value = props.value ?? {};
  const entries = Object.entries<Node>(n.properties ?? {}).filter(
    ([k, v]) => !HIDDEN.has(k) && !(props.skip ?? []).includes(k) && !v["x-hidden"] && !v["x-derived"] && !resolveNode(schema, v)["x-derived"] && !("const" in v),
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
  // Luoghi (x-place): un solo campo "Indirizzo" con i suggerimenti di Google Maps, anche
  // quando nell'invito diventa due righe (luogo e indirizzo). La scelta salva anche l'id del
  // luogo per "Apri in Maps"; scrivere a mano lo toglie.
  const place = n["x-place"] as { fields: string[]; label?: string; note?: string } | undefined;
  const { invalidPaths, examples } = useEditor();
  const placeFields = place?.fields.filter((f) => n.properties?.[f]) ?? [];
  const maxOf = (field: string) => resolveNode(schema, n.properties?.[field] ?? {}).maxLength as number | undefined;
  const fit = (field: string, text: string) => {
    const max = maxOf(field);
    return (max ? text.slice(0, max) : text).trim();
  };
  const withTexts = (base: Record<string, unknown>, texts: string[]) => {
    const next = { ...base };
    placeFields.forEach((f, i) => {
      const v = texts[i] ? fit(f, texts[i]) : "";
      if (v) next[f] = v;
      else delete next[f];
    });
    return next;
  };
  const placeShown = placeFields.map((f) => (typeof value[f] === "string" ? (value[f] as string) : "")).filter(Boolean);
  const renderPlace = () => {
    const [first, second] = placeFields;
    const raw = n.properties![first] as Node;
    const path = `${props.path}/${first}`;
    const max = placeFields.reduce((sum, f) => sum + (maxOf(f) ?? 120), 0) + (placeFields.length - 1) * 2;
    return (
      <PlaceSearch
        key={first}
        label={place!.label ?? raw["x-label"] ?? resolveNode(schema, raw)["x-label"] ?? first}
        path={path}
        value={placeShown.join(", ")}
        example={placeShown.length > 0 && placeShown.every((s) => examples.has(s.trim()))}
        maxLength={max}
        linked={typeof value.placeId === "string"}
        hint={place!.note}
        error={invalidPaths.some((x) => placeFields.some((f) => x === `${props.path}/${f}`)) ? t("invalidField") : undefined}
        onType={(v) => {
          // A mano: con due righe, la parte prima della prima virgola fa da titolo.
          const cut = v.indexOf(",");
          // Senza virgola e troppo lungo per il titolo: tutto nella seconda riga.
          const texts = !second ? [v] : cut >= 0 ? [v.slice(0, cut), v.slice(cut + 1)] : v.trim().length > (maxOf(first) ?? 48) ? ["", v] : [v];
          const next = withTexts(value, texts.map((x) => x.trim()));
          delete next.placeId;
          props.onChange(next);
        }}
        onPick={(s) => {
          const texts = second ? [s.name, s.address] : [[s.name, s.address].filter(Boolean).join(", ")];
          const next = withTexts({ ...value, placeId: s.placeId }, texts);
          // Una ricerca su Maps scritta a parte porterebbe altrove: vince il luogo scelto.
          if (!placeFields.includes("mapsQuery")) delete next.mapsQuery;
          props.onChange(next);
        }}
      />
    );
  };
  const render = ([k, raw]: [string, Node]) => {
    if (placeFields.length && placeFields[0] === k && resolveNode(schema, raw).type === "string") return renderPlace();
    if (placeFields.includes(k)) return null;
    return <SchemaField key={k} name={k} raw={raw} value={value[k]} onChange={set(k)} path={`${props.path}/${k}`} />;
  };
  return (
    <div className={styles.fields}>
      {main.map(render)}
      {advanced.length > 0 && (
        <details className={styles.more}>
          <summary>{t("moreOptions")}</summary>
          <div className={styles.fields}>{advanced.map(render)}</div>
        </details>
      )}
    </div>
  );
}

export function SchemaField(props: { name: string; raw: Node; value: unknown; onChange: (v: unknown) => void; path: string }) {
  const { schema, invalidPaths } = useEditor();
  const t = useTranslations("editor");
  const n = resolveNode(schema, props.raw);
  const label: string = props.raw["x-label"] ?? n["x-label"] ?? props.name;
  const invalid = invalidPaths.some((p) => p === props.path || p.startsWith(`${props.path}/`));
  const common = { label, path: props.path, error: invalid ? t("invalidField") : undefined, hint: n["x-note"] as string | undefined };

  // Le foto (singole, facoltative o in elenco) hanno il loro riquadro: SectionPhotos.
  if (isPhotoField(schema, n)) return null;
  if (n["x-localized"]) return <LocalizedField {...common} node={n} value={props.value} onChange={props.onChange} placeholder={n["x-placeholder"] ?? props.raw["x-placeholder"]} />;
  const types: string[] = Array.isArray(n.type) ? n.type : [n.type];
  if (types.includes("array")) return <ArrayField {...common} node={n} value={props.value as unknown[] | undefined} onChange={props.onChange} />;
  if (types.includes("object") || n.properties) {
    return (
      <fieldset className={styles.group}>
        <legend>{label}</legend>
        <ObjectFields node={n} value={props.value as Record<string, unknown>} onChange={props.onChange} path={props.path} />
      </fieldset>
    );
  }
  if (types.includes("boolean")) {
    return (
      <div className={styles.switchField}>
        <div className={styles.switchRow}>
          <span className={styles.label}>{label}</span>
          {/* Un booleano mai impostato vale il suo default (es. i pallini del dress code: accesi). */}
          <Switch label={label} checked={props.value === undefined ? n.default === true : !!props.value} onChange={(v) => props.onChange(v)} />
        </div>
        {common.hint && <p className={styles.hint}>{common.hint}</p>}
      </div>
    );
  }
  if (n.enum && (n["x-widget"] ?? props.raw["x-widget"]) === "icon") return <IconPicker label={label} path={props.path} options={n.enum} value={props.value as string | undefined} onChange={props.onChange} />;
  if (n.enum) return <SelectField {...common} options={n.enum} value={props.value as string} onChange={props.onChange} />;
  if (types.includes("integer") || types.includes("number")) {
    return (
      <TextField {...common} type="number" inputMode="numeric" min={n.minimum} max={n.maximum} data-path={props.path}
        value={props.value == null ? "" : String(props.value)}
        onChange={(e) => props.onChange(e.target.value === "" ? undefined : Number(e.target.value))} />
    );
  }
  if (n["x-widget"] === "photo-upload") return null;
  if (n.format === "date-time") return <DateTimeField {...common} value={props.value as string} onChange={props.onChange} />;
  if (n.format === "date") return <TextField {...common} type="date" data-path={props.path} value={(props.value as string) ?? ""} onChange={(e) => props.onChange(e.target.value)} />;
  if (n.pattern === TIME_PATTERN || props.name === "time") return <TextField {...common} type="time" data-path={props.path} value={(props.value as string) ?? ""} onChange={(e) => props.onChange(e.target.value)} />;
  if (n["x-widget"] === "color") return <ColorField label={label} path={props.path} value={props.value as string | undefined} onChange={props.onChange} error={common.error} />;
  if (n.format === "uri") return <ExampleText {...common} type="url" value={(props.value as string) ?? ""} onChange={props.onChange} />;
  const multiline = n["x-widget"] === "textarea" || (n.maxLength ?? 0) > 120;
  return <ExampleText {...common} multiline={multiline} maxLength={n.maxLength} value={(props.value as string) ?? ""} onChange={props.onChange} placeholder={n["x-placeholder"]} />;
}

// ---------------------------------------------------------------------------
// Widget
// ---------------------------------------------------------------------------

type Common = { label: string; path: string; error?: string; hint?: string };

type TextInputProps = Common & { value: string; onChange: (v: string) => void; multiline?: boolean; maxLength?: number; placeholder?: string; lang?: string; type?: "url" };

/**
 * Un testo ancora uguale all'esempio del modello si vede in grigio, come suggerimento, e il campo
 * risulta vuoto: si scrive senza doverlo cancellare. Dal primo tasto vale quello che si scrive.
 */
function ExampleText(p: TextInputProps) {
  const { examples } = useEditor();
  const [touched, setTouched] = useState(false);
  const example = !touched && examples.has(p.value.trim());
  return (
    <TextInput
      {...p}
      value={example ? "" : p.value}
      placeholder={example ? p.value : p.placeholder}
      onChange={(v) => {
        setTouched(true);
        p.onChange(v);
      }}
    />
  );
}

export function TextInput(p: TextInputProps) {
  const id = useId();
  if (!p.multiline) {
    return <TextField type={p.type} inputMode={p.type} label={p.label} hint={p.hint} error={p.error} data-path={p.path} value={p.value} maxLength={p.maxLength} placeholder={p.placeholder} lang={p.lang} onChange={(e) => p.onChange(e.target.value)} />;
  }
  const hintId = p.hint ? `${id}-hint` : undefined;
  const errorId = p.error ? `${id}-error` : undefined;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>{p.label}</label>
      <textarea
        id={id}
        className={styles.textarea}
        rows={Math.max(4, Math.ceil((p.value ? 0 : (p.placeholder?.length ?? 0)) / 38))}
        value={p.value}
        maxLength={p.maxLength}
        placeholder={p.placeholder}
        lang={p.lang}
        data-path={p.path}
        aria-invalid={p.error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        onChange={(e) => p.onChange(e.target.value)}
      />
      {p.hint && <p id={hintId} className={styles.hint}>{p.hint}</p>}
      {p.error && <p id={errorId} className={styles.error} role="alert">{p.error}</p>}
    </div>
  );
}

/** Nel passo Sezioni si scrive nella lingua principale; le traduzioni nel passo Lingue. */
function LocalizedField(p: Common & { node: Node; value: unknown; onChange: (v: unknown) => void; placeholder?: string }) {
  const { content } = useEditor();
  const langs = content.languages;
  const primary = langs[0];
  const base = textBase(p.node);
  const write = (v: string) => {
    if (langs.length === 1) return p.onChange(v || undefined);
    const obj: Partial<Record<Locale, string>> = isLocalizedValue(p.value)
      ? { ...(p.value as Partial<Record<Locale, string>>) }
      : typeof p.value === "string" ? { [primary]: p.value } : {};
    obj[primary] = v;
    for (const k of Object.keys(obj) as Locale[]) if (!obj[k]) delete obj[k];
    p.onChange(Object.keys(obj).length ? obj : undefined);
  };
  const multiline = p.node["x-widget"] === "textarea" || (base.maxLength ?? 0) > 120;
  return <ExampleText {...p} value={primaryText(p.value, primary)} onChange={write} multiline={multiline} maxLength={base.maxLength} placeholder={p.placeholder} lang={primary} />;
}

function SelectField(p: Common & { options: string[]; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>{p.label}</label>
      <select id={id} className={styles.select} value={p.value ?? ""} data-path={p.path} onChange={(e) => p.onChange(e.target.value)}>
        {p.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

/** Data e ora nel fuso dell'invito, salvate con lo scostamento giusto (+01:00 / +02:00). */
function DateTimeField(p: Common & { value: string; onChange: (v: string) => void }) {
  const { content } = useEditor();
  const tz = (content.meta?.timeZone as string) ?? "Europe/Rome";
  const local = typeof p.value === "string" ? p.value.slice(0, 16) : "";
  return (
    <TextField label={p.label} hint={p.hint} error={p.error} type="datetime-local" data-path={p.path} value={local}
      onChange={(e) => {
        const v = e.target.value;
        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) p.onChange(zonedIso(v.slice(0, 10), v.slice(11, 16), tz));
      }} />
  );
}

function ArrayField(p: Common & { node: Node; value: unknown[] | undefined; onChange: (v: unknown[]) => void }) {
  const { schema } = useEditor();
  const t = useTranslations("editor");
  const items = p.value ?? [];
  const itemNode = resolveNode(schema, p.node.items);
  const max = p.node.maxItems ?? 50;
  const min = p.node.minItems ?? 0;
  if (isPhotoNode(schema, itemNode)) return null;
  const isObject = itemNode.type === "object" || !!itemNode.properties;
  const set = (i: number, v: unknown) => p.onChange(items.map((x, j) => (j === i ? v : x)));
  const move = (i: number, d: number) => {
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    p.onChange(next);
  };
  return (
    <fieldset className={cn(styles.group, p.error && styles.groupInvalid)}>
      <legend>{p.label}</legend>
      <ol className={styles.items}>
        {items.map((item, i) => {
          const name = `${p.label} ${i + 1}`;
          return (
            <li key={i} className={styles.item}>
              <div className={styles.itemBar}>
                <span className={styles.itemN}>{t("itemN", { n: i + 1 })}</span>
                <span className={styles.tools}>
                  <IconButton label={t("moveUp", { name })} disabled={i === 0} onClick={() => move(i, -1)} icon="chevronUp" />
                  <IconButton label={t("moveDown", { name })} disabled={i === items.length - 1} onClick={() => move(i, 1)} icon="chevronDown" />
                  <IconButton label={t("removeItem", { name })} disabled={items.length <= min} onClick={() => p.onChange(items.filter((_, j) => j !== i))} icon="close" />
                </span>
              </div>
              {isObject ? (
                <ObjectFields node={itemNode} value={item as Record<string, unknown>} onChange={(v) => set(i, v)} path={`${p.path}/${i}`} />
              ) : (
                <SchemaField name={p.label} raw={p.node.items} value={item} onChange={(v) => set(i, v)} path={`${p.path}/${i}`} />
              )}
            </li>
          );
        })}
      </ol>
      {items.length < max && (
        <button type="button" className={styles.add} onClick={() => p.onChange([...items, isObject ? {} : ""])}>
          <Icon name="plus" size={16} /> {t("addItem")}
        </button>
      )}
      {p.hint && <p className={styles.hint}>{p.hint}</p>}
      {p.error && <p className={styles.error} role="alert">{p.error}</p>}
    </fieldset>
  );
}

export function IconButton({ label, icon, disabled, onClick, children }: { label: string; icon: "chevronUp" | "chevronDown" | "close" | "arrowLeft"; disabled?: boolean; onClick: () => void; children?: ReactNode }) {
  return (
    <button type="button" className={styles.iconButton} aria-label={label} disabled={disabled} onClick={onClick}>
      <Icon name={icon} size={16} />
      {children}
    </button>
  );
}
