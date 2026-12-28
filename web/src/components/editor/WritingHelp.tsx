"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { writeSection } from "@/lib/editor/write-actions";
import { setPrimaryText, WRITING_LIMIT_DRAFT, WRITING_LIMIT_UNLOCKED, writableFields } from "@/lib/editor/writing";
import { useEditor } from "./EditorContext";
import fieldStyles from "./SchemaFields.module.css";
import styles from "./Steps.module.css";

export type WritingUsage = { unlocked: boolean; used: number };
type Option = { index: number; name: string };
type Proposal = { path: string; label: string; current: string; text: string; applied: boolean };
type State =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "done"; index: number; type: string; proposals: Proposal[] }
  | { kind: "error"; reason: string };

/**
 * Aiuto AI per i testi (D4-Editor, "Dubbi su cosa scrivere?"): l'assistente propone i testi
 * di una sezione; gli sposi usano quelli che vogliono. 10 richieste in bozza, 30 dopo l'acquisto.
 */
export function WritingHelp(props: { options: Option[]; target: number | null; onTarget: (i: number) => void; open: boolean; onOpen: (open: boolean) => void; usage: WritingUsage; request: number }) {
  const t = useTranslations("editor.writing");
  const { id, content, schema, update, saveNow } = useEditor();
  const limit = props.usage.unlocked ? WRITING_LIMIT_UNLOCKED : WRITING_LIMIT_DRAFT;
  const [remaining, setRemaining] = useState(Math.max(0, limit - props.usage.used));
  const [note, setNote] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const card = useRef<HTMLElement>(null);
  const ids = useId();

  const selected = props.options.some((o) => o.index === props.target) ? props.target! : (props.options[0]?.index ?? null);
  const sections = content.sections as { type: string }[];

  // Solo quando si chiede aiuto da una sezione la card si porta in vista. Aprire o cambiare
  // sezione mentre l'aiuto è aperto non deve far scorrere la pagina.
  useEffect(() => {
    if (props.request > 0) card.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [props.request]);

  const ask = async () => {
    if (selected === null || state.kind === "working") return;
    setState({ kind: "working" });
    const version = await saveNow();
    if (!version) return setState({ kind: "error", reason: "conflict" });
    const fields = writableFields(content, schema, selected);
    const res = await writeSection(id, selected, note, version).catch(() => ({ ok: false as const, reason: "failed" as const, remaining: undefined }));
    if (res.remaining !== undefined) setRemaining(res.remaining);
    if (!res.ok) return setState({ kind: "error", reason: res.reason });
    const byPath = new Map(fields.map((f) => [f.path, f]));
    const proposals = res.texts.filter((x) => x.text !== byPath.get(x.path)?.source.trim()).map((x) => ({ path: x.path, label: byPath.get(x.path)?.label ?? "", current: byPath.get(x.path)?.source ?? "", text: x.text, applied: false }));
    if (!proposals.length) return setState({ kind: "error", reason: "same" });
    setState({ kind: "done", index: selected, type: sections[selected]?.type ?? "", proposals });
  };

  // Le proposte valgono per la sezione al suo posto: se nel frattempo è stata spostata o tolta, si scartano.
  const stale = state.kind === "done" && sections[state.index]?.type !== state.type;
  const apply = (paths: string[]) => {
    if (state.kind !== "done" || stale) return;
    const chosen = state.proposals.filter((p) => paths.includes(p.path) && !p.applied);
    if (!chosen.length) return;
    update((c) => chosen.reduce((acc, p) => setPrimaryText(acc, p.path, p.text), c));
    setState({ ...state, proposals: state.proposals.map((p) => (paths.includes(p.path) ? { ...p, applied: true } : p)) });
  };

  const left = props.usage.unlocked ? t("leftUnlocked", { n: remaining, max: limit }) : t("leftDraft", { n: remaining, max: limit, after: WRITING_LIMIT_UNLOCKED });
  const errorText = (reason: string) => {
    if (reason === "limit") return props.usage.unlocked ? t("errors.limitUnlocked", { max: WRITING_LIMIT_UNLOCKED }) : t("errors.limitDraft", { max: WRITING_LIMIT_DRAFT, after: WRITING_LIMIT_UNLOCKED });
    return t(`errors.${["nothing", "same", "unavailable", "refused", "conflict"].includes(reason) ? reason : "failed"}`);
  };

  return (
    <section ref={card} className={styles.helpCard} aria-labelledby={`${ids}-title`}>
      <span className={styles.helpIcon} aria-hidden="true">
        <Icon name="help" size={16} />
      </span>
      <div className={styles.helpBody}>
        <p className={styles.helpText}>
          <strong id={`${ids}-title`}>{t("title")}</strong> {t("intro")}
        </p>
        {!props.open ? (
          <button type="button" className={styles.helpLink} onClick={() => props.onOpen(true)} aria-expanded={false} aria-controls={`${ids}-panel`}>
            {t("ask")}
          </button>
        ) : (
          <div id={`${ids}-panel`} className={styles.helpPanel}>
            {props.options.length === 0 ? (
              <p className={styles.hint}>{t("noSections")}</p>
            ) : (
              <>
                <div className={fieldStyles.field}>
                  <label htmlFor={`${ids}-section`} className={fieldStyles.label}>
                    {t("section")}
                  </label>
                  <select id={`${ids}-section`} className={fieldStyles.select} value={selected ?? ""} onChange={(e) => props.onTarget(Number(e.target.value))}>
                    {props.options.map((o) => (
                      <option key={o.index} value={o.index}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={fieldStyles.field}>
                  <label htmlFor={`${ids}-note`} className={fieldStyles.label}>
                    {t("note")}
                  </label>
                  <textarea id={`${ids}-note`} className={fieldStyles.textarea} rows={3} maxLength={400} value={note} placeholder={t("notePlaceholder")} onChange={(e) => setNote(e.target.value)} />
                </div>
                <p className={styles.hint}>{left}</p>
                <div className={styles.helpActions}>
                  <button type="button" className={styles.autoButtonSage} disabled={remaining === 0 || state.kind === "working" || selected === null} onClick={() => void ask()}>
                    {state.kind === "working" ? <span className={styles.spinner} aria-hidden="true" /> : <Icon name="arrowRight" size={16} />}
                    {state.kind === "done" ? t("retry") : t("submit")}
                  </button>
                  <button type="button" className={styles.smallButton} onClick={() => props.onOpen(false)}>
                    {t("close")}
                  </button>
                </div>
              </>
            )}
            <p role="status" aria-live="polite" className={styles.autoStatus}>
              {state.kind === "working" ? t("working") : ""}
            </p>
            {state.kind === "error" && (
              <p role="alert" className={styles.photoError}>
                {errorText(state.reason)}
              </p>
            )}
            {state.kind === "done" && !stale && (
              <div className={styles.proposals} aria-labelledby={`${ids}-proposals`}>
                <div className={styles.cardHead}>
                  <h3 id={`${ids}-proposals`} className={styles.cardTitle}>
                    {t("proposals")}
                  </h3>
                  {state.proposals.some((p) => !p.applied) && (
                    <button type="button" className={styles.smallButton} onClick={() => apply(state.proposals.map((p) => p.path))}>
                      {t("useAll")}
                    </button>
                  )}
                </div>
                <p className={styles.hint}>{content.languages.length > 1 ? `${t("proposalsHint")} ${t("englishHint")}` : t("proposalsHint")}</p>
                <ul className={styles.proposalList}>
                  {state.proposals.map((p) => (
                    <li key={p.path} className={cn(styles.proposal, p.applied && styles.proposalUsed)}>
                      <p className={styles.transLabel}>{p.label}</p>
                      <p className={styles.proposalText}>{p.text}</p>
                      {p.current && p.current !== p.text && <p className={styles.proposalNow}>{t("now", { text: p.current })}</p>}
                      {p.applied ? (
                        <p className={styles.proposalDone}>
                          <Icon name="check" size={14} /> {t("used")}
                        </p>
                      ) : (
                        <button type="button" className={styles.smallButton} onClick={() => apply([p.path])} aria-label={t("useLabel", { label: p.label })}>
                          {t("use")}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
