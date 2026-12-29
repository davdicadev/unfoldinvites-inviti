"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { InvitationContent, Locale } from "@unfold/templates";
import { moveDay, setDayCount, zonedIso } from "@unfold/templates/client";
import { Field, Segmented } from "@/components/ui";
import { useEditor } from "./EditorContext";
import { ObjectFields, primaryText } from "./SchemaFields";
import styles from "./Steps.module.css";

type Day = InvitationContent["days"][number];
const LABELS = {
  it: { before: "Welcome party", main: "Il grande giorno", after: "Brunch" },
  en: { before: "Welcome party", main: "The big day", after: "Brunch" },
};

/** Passo 1: i giorni di festa dell'invito, o data, ora e luogo di Save the Date e Pop-Up. */
export function StepDays() {
  return useEditor().schema.properties.days?.maxItems === 1 ? <StepEvent /> : <StepFeastDays />;
}

/** Save the Date e Pop-Up: un giorno solo. L'ora serve al conto alla rovescia e al calendario degli ospiti. */
function StepEvent() {
  const t = useTranslations("editor.days");
  const { content, update, schema, invalidPaths } = useEditor();
  const day = content.days[0];
  const start = String((content.event as { start?: string } | undefined)?.start ?? "");
  const setTime = (time: string) =>
    update((c) => ({ ...c, event: { ...(c.event as object), start: zonedIso(c.days[0].date, time, (c.meta as { timeZone?: string } | undefined)?.timeZone) } }) as InvitationContent);
  return (
    <section className={styles.card} aria-label={t("event")}>
      <Field label={t("date")} type="date" value={day.date} onChange={(e) => e.target.value && update((c) => moveDay(c, day.id, e.target.value))} error={invalidPaths.some((p) => p.startsWith("/days")) ? t("dateInvalid") : undefined} />
      <Field label={t("time")} type="time" value={start.slice(11, 16)} onChange={(e) => e.target.value && setTime(e.target.value)} />
      <ObjectFields
        node={schema.properties.event}
        value={content.event as Record<string, unknown>}
        path="/event"
        skip={["start"]}
        onChange={(v) => update((c) => ({ ...c, event: { ...(c.event as object), ...v } }))}
      />
    </section>
  );
}

/** Quanti giorni dura la festa, con data e nome di ciascuno. */
function StepFeastDays() {
  const t = useTranslations("editor.days");
  const tStart = useTranslations("start");
  const format = useFormatter();
  const { content, update, requireComplete, invalidPaths } = useEditor();
  const langs = content.languages;
  const primary = langs[0];
  const days = content.days;
  const essential = content.tier === "essential";

  const labels = Object.fromEntries(
    (["before", "main", "after"] as const).map((k) => [
      k,
      langs.length > 1 ? Object.fromEntries(langs.map((l) => [l, (LABELS as Record<string, typeof LABELS.it>)[l]?.[k] ?? LABELS.it[k]])) : LABELS.it[k],
    ]),
  );

  const setCount = (v: "1" | "2" | "3") => {
    const apply = (c: InvitationContent) => setDayCount(c, Number(v), labels);
    if (v === "1") update(apply);
    else requireComplete({ kind: "days" }, apply);
  };

  const setTitle = (day: Day, value: string) =>
    update((c) => ({
      ...c,
      days: c.days.map((d) => {
        if (d.id !== day.id) return d;
        const next = { ...d };
        if (langs.length === 1) next.title = value || undefined;
        else {
          const obj = typeof d.title === "object" && d.title ? { ...(d.title as Partial<Record<Locale, string>>) } : typeof d.title === "string" ? { [primary]: d.title } : {};
          obj[primary] = value;
          next.title = obj;
        }
        if (!next.title) delete next.title;
        return next;
      }),
    }));

  const dateLabel = (d: Day) => format.dateTime(new Date(`${d.date}T12:00:00`), { weekday: "long", day: "numeric", month: "long" });
  const dateInvalid = invalidPaths.some((p) => p === "/days" || p.startsWith("/days/"));

  return (
    <div className={styles.stack}>
      <section className={styles.card} aria-labelledby="days-count">
        <h2 id="days-count" className={styles.cardTitle}>
          {t("countTitle")}
        </h2>
        <Segmented
          mode="radio"
          label={tStart("daysGroup")}
          value={String(days.length) as "1" | "2" | "3"}
          onChange={setCount}
          options={[
            { value: "1", label: tStart("days1") },
            { value: "2", label: tStart("days2"), badge: essential ? tStart("completeBadge") : undefined },
            { value: "3", label: tStart("days3"), badge: essential ? tStart("completeBadge") : undefined },
          ]}
        />
        <p className={styles.hint}>{t("countHint")}</p>
      </section>

      {days.map((d, i) => (
        <section key={d.id} className={styles.card} aria-labelledby={`day-${d.id}`}>
          <div className={styles.cardHead}>
            <h2 id={`day-${d.id}`} className={styles.cardTitle}>
              {t("dayN", { n: i + 1 })} · <span className={styles.capitalize}>{dateLabel(d)}</span>
            </h2>
            {d.main && <span className={styles.badge}>{t("main")}</span>}
          </div>
          <Field
            label={t("date")}
            type="date"
            value={d.date}
            onChange={(e) => {
              const v = e.target.value;
              if (v) update((c) => moveDay(c, d.id, v));
            }}
            error={dateInvalid ? t("dateError") : undefined}
          />
          <Field label={t("name")} placeholder={t("namePlaceholder")} maxLength={40} value={primaryText(d.title, primary)} onChange={(e) => setTitle(d, e.target.value)} />
        </section>
      ))}
    </div>
  );
}
