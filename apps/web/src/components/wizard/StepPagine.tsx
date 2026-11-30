"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { tierAllowsClient } from "./tiers";
import { ObjectFields } from "./fields";
import { LangSwitch } from "./LangSwitch";
import { useWizard } from "./WizardContext";

type Section = { type: string; enabled?: boolean; day?: string; [k: string]: unknown };

export function StepPagine({ sectionDefaults }: { sectionDefaults: Record<string, Section> }) {
  const t = useTranslations("wizard");
  const format = useFormatter();
  const { content, update, schema, catalog } = useWizard();
  const [open, setOpen] = useState<number | null>(null);
  const tier = content.tier ?? "complete";
  const info = Object.fromEntries(catalog.map((s) => [s.type, s]));
  const sections = content.sections as Section[];
  const days = content.days;
  const dayDate = (id?: string) => {
    const d = days.find((x) => x.id === id);
    return d ? format.dateTime(new Date(`${d.date}T12:00:00`), { weekday: "long", day: "numeric", month: "long" }) : null;
  };

  const setSections = (fn: (s: Section[]) => Section[]) => update((c) => ({ ...c, sections: fn(c.sections as Section[]) }));
  const patch = (i: number, v: Partial<Section>) => setSections((s) => s.map((x, j) => (j === i ? { ...x, ...v } : x)));

  // Si spostano solo tra le pagine accese, mai prima della copertina o dopo la chiusura.
  const movable = (i: number) => !info[sections[i].type]?.fixed;
  const neighbour = (i: number, dir: -1 | 1) => {
    for (let j = i + dir; j >= 0 && j < sections.length; j += dir) {
      if (sections[j].enabled === false) continue;
      return movable(j) ? j : -1;
    }
    return -1;
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = neighbour(i, dir);
    if (j < 0) return;
    setSections((s) => {
      const next = [...s];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    if (open === i) setOpen(j);
  };

  const present = new Set(sections.map((s) => s.type));
  const addable = catalog.filter((s) => !s.fixed && (s.repeatable || !present.has(s.type)) && sectionDefaults[s.type]);
  const add = (type: string) => {
    const closing = sections.findIndex((s) => s.type === "closing");
    const at = closing === -1 ? sections.length : closing;
    const base = structuredClone(sectionDefaults[type]);
    delete base.id;
    if (info[type]?.dayBound) base.day = days.find((d) => d.main)?.id ?? days[0]?.id;
    else delete base.day;
    setSections((s) => [...s.slice(0, at), { ...base, enabled: true }, ...s.slice(at)]);
    setOpen(at);
  };

  const enabled = sections.map((s, i) => ({ s, i })).filter(({ s }) => s.enabled !== false);
  const off = sections.map((s, i) => ({ s, i })).filter(({ s }) => s.enabled === false);

  const card = ({ s, i }: { s: Section; i: number }) => {
    const meta = info[s.type];
    const name = meta?.label ?? s.type;
    const locked = !tierAllowsClient(tier, meta?.tier ?? "essential");
    const isOpen = open === i;
    const panelId = `sec-${i}`;
    return (
      <li key={i} className={`sec-card${isOpen ? " is-open" : ""}${s.enabled === false ? " is-off" : ""}`}>
        <div className="sec-card__row">
          <div className="sec-card__name">
            <span className="sec-card__title">{name}</span>
            {meta?.dayBound && s.day && days.length > 1 ? <span className="tag">{dayDate(s.day)}</span> : null}
            {locked ? <span className="tag tag-draft">{t("onlyComplete")}</span> : null}
            {meta?.fixed ? <span className="small">{t("fixed")}</span> : null}
          </div>
          <div className="sec-card__tools">
            {s.enabled !== false && !meta?.fixed ? (
              <>
                <button type="button" className="icon-btn" aria-label={t("moveUp", { name })} disabled={neighbour(i, -1) < 0} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className="icon-btn" aria-label={t("moveDown", { name })} disabled={neighbour(i, 1) < 0} onClick={() => move(i, 1)}>↓</button>
              </>
            ) : null}
            {!meta?.fixed ? (
              <button type="button" role="switch" className="switch" aria-checked={s.enabled !== false} aria-label={t("sectionOn", { name })}
                disabled={locked && s.enabled === false} onClick={() => patch(i, { enabled: s.enabled === false })} />
            ) : null}
          </div>
        </div>
        {s.enabled !== false ? (
          <button type="button" className="sec-card__toggle" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setOpen(isOpen ? null : i)}>
            {isOpen ? t("close") : t("edit")}
          </button>
        ) : null}
        {isOpen ? (
          <div id={panelId} className="sec-card__body">
            {meta?.dayBound && days.length > 1 ? (
              <label className="field">
                <span className="field__label">{t("dayOf")}</span>
                <select className="input" value={s.day ?? ""} onChange={(e) => patch(i, { day: e.target.value })}>
                  {days.map((d) => <option key={d.id} value={d.id}>{dayDate(d.id)}</option>)}
                </select>
              </label>
            ) : null}
            {s.type === "rsvp" && schema.properties.rsvp ? (
              // Impostazioni delle risposte: valgono per tutto l'invito.
              <ObjectFields node={schema.properties.rsvp} value={content.rsvp as Record<string, unknown>} path="/rsvp"
                onChange={(v) => update((c) => ({ ...c, rsvp: { ...v, endpoint: null } }))} />
            ) : null}
            <ObjectFields node={schema.$defs[s.type]} value={s} path={`/sections/${i}`}
              onChange={(v) => setSections((all) => all.map((x, j) => (j === i ? ({ ...x, ...v, type: x.type, enabled: x.enabled, day: x.day } as Section) : x)))} />
            {meta?.repeatable ? (
              <button type="button" className="link-serif" onClick={() => { setSections((all) => all.filter((_, j) => j !== i)); setOpen(null); }}>{t("remove")}</button>
            ) : null}
          </div>
        ) : null}
      </li>
    );
  };

  return (
    <div className="step">
      <LangSwitch />
      <ol className="sec-list">{enabled.map(card)}</ol>
      {off.length ? (
        <>
          <h2 className="caps step__group">{t("groups.off")}</h2>
          <ol className="sec-list">{off.map(card)}</ol>
        </>
      ) : null}
      {addable.length ? (
        <details className="add-section">
          <summary className="link-serif">+ {t("addSection")}</summary>
          <ul className="row-wrap">
            {addable.map((s) => {
              const locked = !tierAllowsClient(tier, s.tier);
              return (
                <li key={s.type}>
                  <button type="button" className="chip chip--add" disabled={locked} onClick={() => add(s.type)}>
                    {s.label}{locked ? ` · ${t("onlyComplete")}` : ""}
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
