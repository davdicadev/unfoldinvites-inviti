"use client";

import { useTranslations } from "next-intl";
import { initials, LOCALES, mainDay, moveDay, setDayCount, setLanguages, syncDerived, TIER_LIMITS, type Locale } from "@unfold/templates/client";
import type { InvitationContent, LocalizedText } from "@unfold/templates";
import { Field } from "./fields";
import { useWizard } from "./WizardContext";

const DAY_LABELS: Record<"before" | "main" | "after", Partial<Record<Locale, string>>> = {
  before: { it: "Welcome party", en: "Welcome party" },
  main: { it: "Il grande giorno", en: "The big day" },
  after: { it: "Il giorno dopo", en: "The day after" },
};

function labelsFor(langs: Locale[]) {
  const pick = (k: keyof typeof DAY_LABELS): LocalizedText => {
    const v = Object.fromEntries(langs.filter((l) => DAY_LABELS[k][l]).map((l) => [l, DAY_LABELS[k][l]!]));
    return langs.length === 1 ? (v[langs[0]] ?? DAY_LABELS[k].it!) : v;
  };
  return { before: pick("before"), main: pick("main"), after: pick("after") };
}

export function StepGiorni() {
  const t = useTranslations("wizard");
  const tl = useTranslations("languages");
  const ts = useTranslations("start");
  const { content, update, schema, catalog, product } = useWizard();
  // Il Save the Date: un giorno solo, nessuna versione, fino a 3 lingue.
  const isInvitation = product === "invitation";
  const tier = content.tier ?? "complete";
  const days = content.days;
  const langs = content.languages;
  const maxLangs = TIER_LIMITS[tier].languages;

  const setCouple = (k: "partner1" | "partner2" | "monogram", v: string) =>
    update((c) => {
      const couple = { ...c.couple, [k]: v };
      // Il monogramma segue i nomi finché non lo si cambia a mano.
      if (k !== "monogram" && c.couple.monogram === initials(c.couple.partner1, c.couple.partner2)) {
        couple.monogram = initials(couple.partner1, couple.partner2);
      }
      return { ...c, couple };
    });

  const setMain = (id: string) => update((c) => syncDerived({ ...c, days: c.days.map((d) => ({ ...d, main: d.id === id })) }));
  const setDayTitle = (id: string, v: unknown) =>
    update((c) => ({ ...c, days: c.days.map((d) => (d.id === id ? (v === undefined ? (({ title: _t, ...rest }) => rest)(d) : { ...d, title: v as LocalizedText }) : d)) }));

  const setTier = (next: "essential" | "complete") =>
    update((c) => {
      if (next === "essential") {
        const off = new Set(catalog.filter((s) => s.tier === "complete").map((s) => s.type));
        return { ...c, tier: next, sections: c.sections.map((s) => (off.has(s.type) ? { ...s, enabled: false } : s)) } as InvitationContent;
      }
      return { ...c, tier: next };
    });
  const canEssential = langs.length <= TIER_LIMITS.essential.languages;

  return (
    <div className="step">
      <section className="panel" aria-labelledby="sposi">
        <h2 id="sposi" className="caps">{t("couple")}</h2>
        <div className="grid-2">
          <label className="field"><span className="field__label">{schema.properties.couple.properties.partner1["x-label"] ?? "Primo nome"}</span>
            <input className="input" value={content.couple.partner1} maxLength={24} onChange={(e) => setCouple("partner1", e.target.value)} /></label>
          <label className="field"><span className="field__label">{schema.properties.couple.properties.partner2["x-label"] ?? "Secondo nome"}</span>
            <input className="input" value={content.couple.partner2} maxLength={24} onChange={(e) => setCouple("partner2", e.target.value)} /></label>
        </div>
        <label className="field field--narrow"><span className="field__label">{t("monogram")}</span>
          <input className="input" value={content.couple.monogram ?? ""} maxLength={5} onChange={(e) => setCouple("monogram", e.target.value)} /></label>
      </section>

      <section aria-labelledby="durata">
        <h2 id="durata" className="step__h2">{isInvitation ? t("howLong") : t("weddingDay")}</h2>
        {isInvitation ? <div role="radiogroup" aria-labelledby="durata" className="segs">
          {[1, 2, 3].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={days.length === n} className="seg"
              onClick={() => update((c) => setDayCount(c, n, labelsFor(c.languages)))}>
              {ts("days", { count: n })}
            </button>
          ))}
        </div> : null}
        <ol className="days">
          {days.map((d, i) => (
            <li key={d.id} className={`day-card${d.main ? " is-main" : ""}`}>
              {isInvitation ? <div className="day-card__head">
                <span className="caps">{t("dayN", { n: i + 1 })}</span>
                <label className="radio">
                  <input type="radio" name="main-day" checked={!!d.main} onChange={() => setMain(d.id)} />
                  {t("mainDay")}
                </label>
              </div> : null}
              <div className="grid-2">
                <label className="field"><span className="field__label">{t("date")}</span>
                  <input className="input" type="date" value={d.date} onChange={(e) => e.target.value && update((c) => moveDay(c, d.id, e.target.value))} /></label>
                {isInvitation ? <Field name="title" raw={schema.properties.days.items.properties.title} value={d.title} path={`/days/${i}/title`} onChange={(v) => setDayTitle(d.id, v)} /> : null}
              </div>
            </li>
          ))}
        </ol>
        {isInvitation ? <p className="small">{t("dayHint")}</p> : null}
      </section>

      <section className="panel panel--sage" aria-labelledby="lingue">
        <h2 id="lingue" className="step__h2">{t("languages")}</h2>
        <ul className="chips">
          {langs.map((l, i) => (
            <li key={l} className="chip">
              <span lang={l}>{tl(l)}</span>
              {i === 0 ? <span className="chip__note">{t("primary")}</span> : (
                <button type="button" className="chip__x" aria-label={t("removeLanguage", { lang: tl(l) })}
                  onClick={() => update((c) => setLanguages(c, c.languages.filter((x) => x !== l)))}>×</button>
              )}
            </li>
          ))}
        </ul>
        {langs.length < maxLangs ? (
          <div className="row-wrap">
            {LOCALES.filter((l) => !langs.includes(l)).map((l) => (
              <button key={l} type="button" className="chip chip--add" onClick={() => update((c) => setLanguages(c, [...c.languages, l]))}>
                + <span lang={l}>{tl(l)}</span>
              </button>
            ))}
          </div>
        ) : null}
        <p className="small">{isInvitation ? t("languagesLimit", { tier: tier === "essential" ? "Essential" : "Complete", count: maxLangs }) : t("languagesLimitStd", { count: maxLangs })}</p>
      </section>

      {isInvitation ? <section aria-labelledby="versione">
        <h2 id="versione" className="step__h2">{t("version")}</h2>
        <div role="radiogroup" aria-labelledby="versione" className="segs">
          <button type="button" role="radio" aria-checked={tier === "essential"} className="seg" disabled={!canEssential && tier !== "essential"} onClick={() => setTier("essential")}>Essential</button>
          <button type="button" role="radio" aria-checked={tier === "complete"} className="seg" onClick={() => setTier("complete")}>Complete</button>
        </div>
        <p className="small">{t("versionHint")}</p>
      </section> : null}
      <p className="visually-hidden" aria-live="polite">{mainDay(content)?.date}</p>
    </div>
  );
}
