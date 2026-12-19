"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { InvitationContent, Locale, SectionInfo } from "@unfold/templates";
import { setLanguages } from "@unfold/templates/client";
import { Icon, Segmented, Switch } from "@/components/ui";
import { cn } from "@/lib/cn";
import { localizedFields, setTranslation, type LocalizedField } from "@/lib/editor/localized";
import { AUTO_TRANSLATION_LIMIT } from "@/lib/editor/steps";
import { autoTranslate, setAutoTranslateChoice } from "@/lib/editor/translate-actions";
import { useEditor } from "./EditorContext";
import { TextInput } from "./SchemaFields";
import styles from "./Steps.module.css";

type Filter = "todo" | "all";
type AutoState = { kind: "idle" } | { kind: "running" } | { kind: "done"; count: number } | { kind: "error"; reason: string };

/**
 * Passo 5 (D4-Editor): italiano e inglese. L'inglese si scrive a mano; dopo l'acquisto
 * dell'invito c'è anche la traduzione automatica, fino a 10 volte (decisione del 19/12/2026).
 */
export function StepLanguages({ unlocked, used, wanted: initialWanted }: { unlocked: boolean; used: number; wanted: boolean }) {
  const t = useTranslations("editor.languages");
  const tStart = useTranslations("start");
  const { id, content, update, schema, catalog, requireComplete, saveNow } = useEditor();
  const hasEnglish = content.languages.includes("en");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [filter, setFilter] = useState<Filter>("todo");
  const [remaining, setRemaining] = useState(Math.max(0, AUTO_TRANSLATION_LIMIT - used));
  const [auto, setAuto] = useState<AutoState>({ kind: "idle" });
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [wanted, setWanted] = useState(initialWanted);
  const [choiceError, setChoiceError] = useState(false);
  const choose = async (on: boolean) => {
    setWanted(on);
    setChoiceError(false);
    const res = await setAutoTranslateChoice(id, on).catch(() => ({ ok: false }));
    if (!res.ok) {
      setWanted(!on);
      setChoiceError(true);
    }
  };
  const info: Record<string, SectionInfo> = Object.fromEntries(catalog.map((c) => [c.type, c]));

  const fields = useMemo(() => (hasEnglish ? localizedFields(content, schema, "en") : []), [content, schema, hasEnglish]);
  const missing = fields.filter((f) => !f.target.trim()).length;
  const shown = filter === "todo" ? fields.filter((f) => !f.target.trim() || fresh.has(f.path)) : fields;

  const addEnglish = () => {
    const apply = (c: InvitationContent) => setLanguages(c, ["it", "en"] as Locale[]);
    requireComplete({ kind: "languages" }, apply);
  };
  const removeEnglish = () => {
    update((c) => setLanguages(c, ["it"] as Locale[]));
    setConfirmRemove(false);
    setFresh(new Set());
  };
  const write = (f: LocalizedField, text: string) => update((c) => setTranslation(c, f.path, "en", text));

  const runAuto = async () => {
    setAuto({ kind: "running" });
    const version = await saveNow();
    if (!version) return setAuto({ kind: "error", reason: "conflict" });
    const res = await autoTranslate(id, version).catch(() => ({ ok: false as const, reason: "failed" as const, remaining: undefined }));
    if (res.remaining !== undefined) setRemaining(res.remaining);
    if (!res.ok) return setAuto({ kind: "error", reason: res.reason });
    update((c) => res.translations.reduce((acc, tr) => setTranslation(acc, tr.path, "en", tr.text), c));
    setFresh(new Set(res.translations.map((tr) => tr.path)));
    setFilter("todo");
    setAuto({ kind: "done", count: res.translations.length });
  };

  const groupTitle = (f: LocalizedField) => {
    if (f.section !== null) return info[(content.sections[f.section] as { type: string }).type]?.label ?? "";
    return t.has(`groups.${f.group}`) ? t(`groups.${f.group}`) : f.group;
  };

  return (
    <div className={styles.stack}>
      <section className={styles.card} aria-labelledby="lingue-scelta">
        <h2 id="lingue-scelta" className={styles.cardTitle}>
          {t("choose")}
        </h2>
        <div className={styles.langChips}>
          <span className={cn(styles.langChip, styles.langChipOn)}>
            <Icon name="check" size={14} /> {t("italian")} <span className={styles.langNote}>{t("primary")}</span>
          </span>
          <button type="button" className={cn(styles.langChip, hasEnglish && styles.langChipOn)} aria-pressed={hasEnglish} onClick={() => (hasEnglish ? setConfirmRemove(true) : addEnglish())}>
            {hasEnglish ? <Icon name="check" size={14} /> : <Icon name="plus" size={14} />} {t("english")}
            {content.tier === "essential" && <span className={styles.badgeSmall}>{tStart("completeBadge")}</span>}
          </button>
        </div>
        {confirmRemove && (
          <div className={styles.confirm} role="alertdialog" aria-labelledby="lingue-togli">
            <p id="lingue-togli">{t("removeConfirm")}</p>
            <div className={styles.confirmActions}>
              <button type="button" className={styles.smallButton} onClick={() => setConfirmRemove(false)}>
                {t("keep")}
              </button>
              <button type="button" className={cn(styles.smallButton, styles.dangerButton)} onClick={removeEnglish}>
                {t("remove")}
              </button>
            </div>
          </div>
        )}
        {!hasEnglish && <p className={styles.hint}>{t("onlyItalian")}</p>}
      </section>

      {hasEnglish && (
        <>
          <section className={cn(styles.card, styles.autoCard)} aria-labelledby="lingue-auto">
            <div className={styles.cardHead}>
              <h2 id="lingue-auto" className={styles.cardTitle}>
                {t("auto.title")}
              </h2>
              <span className={styles.badge}>{unlocked ? t("auto.left", { n: remaining, max: AUTO_TRANSLATION_LIMIT }) : t("auto.afterPurchase")}</span>
            </div>
            {unlocked ? (
              <>
                <p className={styles.autoText}>{t("auto.unlockedText", { max: AUTO_TRANSLATION_LIMIT })}</p>
                <button type="button" className={styles.autoButton} disabled={remaining === 0 || auto.kind === "running"} onClick={() => void runAuto()}>
                  {auto.kind === "running" ? <span className={styles.spinner} aria-hidden="true" /> : <Icon name="arrowRight" size={16} />}
                  {auto.kind === "running" ? t("auto.running") : t("auto.button")}
                </button>
              </>
            ) : (
              <>
                <div className={styles.autoChoice}>
                  <span id="lingue-auto-scelta" className={styles.autoChoiceLabel}>
                    {t("auto.choice")}
                  </span>
                  <Switch label={t("auto.choice")} checked={wanted} onChange={(on) => void choose(on)} />
                </div>
                <p className={styles.autoText}>{wanted ? t("auto.chosenText", { max: AUTO_TRANSLATION_LIMIT }) : t("auto.lockedText", { max: AUTO_TRANSLATION_LIMIT })}</p>
                {choiceError && (
                  <p role="alert" className={styles.photoError}>
                    {t("auto.errors.choice")}
                  </p>
                )}
              </>
            )}
            <div role="status" className={styles.autoStatus}>
              {auto.kind === "done" && t("auto.done", { count: auto.count })}
            </div>
            {auto.kind === "error" && (
              <p role="alert" className={styles.photoError}>
                {t.has(`auto.errors.${auto.reason}`) ? t(`auto.errors.${auto.reason}`) : t("auto.errors.failed")}
              </p>
            )}
          </section>

          <section className={styles.card} aria-labelledby="lingue-testi">
            <div className={styles.cardHead}>
              <h2 id="lingue-testi" className={styles.cardTitle}>
                {t("texts")}
              </h2>
              <span className={styles.slotCount}>{missing === 0 ? t("allDone") : t("missing", { count: missing })}</span>
            </div>
            <p className={styles.hint}>{!unlocked && wanted ? t("manualHintAuto") : t("manualHint")}</p>
            <Segmented
              mode="tabs"
              label={t("filter")}
              value={filter}
              onChange={setFilter}
              idPrefix="lingue-filtro"
              options={[
                { value: "todo", label: t("filterTodo") },
                { value: "all", label: t("filterAll", { count: fields.length }) },
              ]}
            />
            <div role="tabpanel" id={`lingue-filtro-${filter}`} className={styles.transList}>
              {shown.length === 0 && <p className={styles.empty}>{t("nothingTodo")}</p>}
              {shown.map((f, i) => {
                const title = groupTitle(f);
                const showTitle = i === 0 || groupTitle(shown[i - 1]) !== title;
                return (
                  <div key={f.path} className={styles.transItem}>
                    {showTitle && <h3 className={styles.transGroup}>{title}</h3>}
                    <p className={styles.transSource} lang="it">
                      <span className={styles.transLabel}>{f.label}</span>
                      {f.source}
                    </p>
                    <TextInput
                      label={t("englishOf", { label: f.label })}
                      path={f.path}
                      value={f.target}
                      onChange={(v) => write(f, v)}
                      multiline={f.multiline}
                      maxLength={f.maxLength}
                      lang="en"
                      hint={fresh.has(f.path) ? t("review") : undefined}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
