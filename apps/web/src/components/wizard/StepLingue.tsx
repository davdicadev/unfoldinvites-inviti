"use client";

import { useTranslations } from "next-intl";
import { missingTranslations, type Locale } from "@unfold/templates/client";
import { useWizard } from "./WizardContext";
import { resolveNode } from "./fields";

type AnyRec = Record<string, unknown>;

function getAt(obj: unknown, path: string): unknown {
  return path.split("/").slice(1).reduce<unknown>((o, k) => (o == null ? o : (o as AnyRec)[k]), obj);
}
function setAt<T>(obj: T, path: string, value: unknown): T {
  const keys = path.split("/").slice(1);
  const walk = (o: unknown, i: number): unknown => {
    const k = keys[i];
    const cur = Array.isArray(o) ? [...o] : { ...(o as AnyRec) };
    (cur as AnyRec)[k] = i === keys.length - 1 ? value : walk((o as AnyRec)?.[k], i + 1);
    return cur;
  };
  return walk(obj, 0) as T;
}

export function StepLingue() {
  const t = useTranslations("wizard");
  const tl = useTranslations("languages");
  const { content, update, schema, catalog } = useWizard();
  const langs = content.languages;
  if (langs.length < 2) return <div className="step"><p className="panel panel--sage">{t("translations.single")}</p></div>;

  const primary = langs[0];
  const missing = missingTranslations(content, schema);
  const labelFor = (path: string) => {
    const parts = path.split("/").slice(1);
    let where = "";
    let node = schema.properties[parts[0]];
    let i = 1;
    if (parts[0] === "sections") {
      const sec = (content.sections as AnyRec[])[Number(parts[1])];
      where = catalog.find((c) => c.type === sec?.type)?.label ?? String(sec?.type);
      node = schema.$defs[String(sec?.type)];
      i = 2;
    } else {
      where = node?.["x-label"] ?? parts[0];
    }
    let label = "";
    for (; i < parts.length; i++) {
      const n = resolveNode(schema, node);
      const p = parts[i];
      if (/^\d+$/.test(p)) { node = n.items; label = `${label} ${Number(p) + 1}`.trim(); continue; }
      node = n.properties?.[p];
      label = resolveNode(schema, node)?.["x-label"] ?? node?.["x-label"] ?? p;
    }
    return { where, label };
  };

  return (
    <div className="step">
      {langs.slice(1).map((lang: Locale) => {
        const items = missing.filter((m) => m.lang === lang);
        return (
          <section key={lang} className="panel" aria-labelledby={`tr-${lang}`}>
            <h2 id={`tr-${lang}`} className="step__h2">{tl(lang)}</h2>
            {items.length === 0 ? <p className="notice">{t("translations.done")}</p> : (
              <>
                <p className="small">{t("translations.count", { count: items.length, lang: tl(lang) })}</p>
                <ol className="tr-list">
                  {items.map(({ path }) => {
                    const value = getAt(content, path);
                    const original = typeof value === "string" ? value : (value as AnyRec)?.[primary];
                    const { where, label } = labelFor(path);
                    const id = `tr-${lang}-${path.replaceAll("/", "-")}`;
                    return (
                      <li key={path} className="tr-item">
                        <p className="caps">{where}</p>
                        <p className="small">{t("translations.original", { lang: tl(primary) })} · {label}</p>
                        <p className="tr-item__orig" lang={primary}>{String(original ?? "")}</p>
                        <label className="visually-hidden" htmlFor={id}>{`${label} · ${tl(lang)}`}</label>
                        <textarea id={id} className="input input--area" rows={2} lang={lang}
                          onBlur={(e) => {
                            const v = e.target.value.trim();
                            if (!v) return;
                            update((c) => {
                              const cur = getAt(c, path);
                              const obj = typeof cur === "string" ? { [primary]: cur } : { ...(cur as AnyRec) };
                              return setAt(c, path, { ...obj, [lang]: v });
                            });
                          }} />
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
