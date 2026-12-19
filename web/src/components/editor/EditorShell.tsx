"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { isStep, STEPS, type Step } from "@/lib/editor/steps";
import { useEditor } from "./EditorContext";
import styles from "./EditorShell.module.css";
import { UpgradeScreen } from "./UpgradeScreen";

/** Struttura dell'editor (D4-Editor): fascia verde con i passi, contenuto, Indietro/Avanti. */
export function EditorShell({ children }: { children: ReactNode }) {
  const t = useTranslations("editor");
  const segment = useSelectedLayoutSegment();
  const step: Step = segment && isStep(segment) ? segment : "giorni";
  const n = STEPS.indexOf(step);
  const { id, content, templateName, status, pendingUpgrade, resolveUpgrade } = useEditor();
  const base = `/app/inviti/${id}/modifica`;
  const current = useRef<HTMLAnchorElement>(null);

  // Il passo attivo resta visibile nella fila dei passi.
  useEffect(() => {
    current.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [step]);

  if (pendingUpgrade) {
    return <UpgradeScreen reason={pendingUpgrade.reason} onUpgrade={() => resolveUpgrade(true)} onStay={() => resolveUpgrade(false)} />;
  }

  const couple = content.couple ?? { partner1: "", partner2: "" };
  const statusText = {
    idle: t("status.saved"),
    saving: t("status.saving"),
    saved: t("status.saved"),
    error: t("status.error"),
    conflict: t("status.conflict"),
  }[status];
  const prev = n > 0 ? `${base}/${STEPS[n - 1]}` : null;
  const next = n < STEPS.length - 1 ? `${base}/${STEPS[n + 1]}` : null;

  return (
    <div className={styles.editor}>
      <header className={styles.band}>
        <div className={styles.column}>
          <div className={styles.top}>
            <Link href="/app" className={styles.close} aria-label={t("exit")}>
              <Icon name="close" size={18} />
            </Link>
            <div className={styles.who}>
              <p className={styles.names}>
                {couple.partner1} &amp; {couple.partner2}
              </p>
              <p className={cn(styles.status, (status === "error" || status === "conflict") && styles.statusBad)} role="status" aria-live="polite" data-status={status}>
                {templateName} · {statusText}
              </p>
            </div>
            <a href={`/frame/invito/${id}`} target="_blank" rel="noopener" className={styles.preview}>
              {t("preview")}
            </a>
          </div>
          <nav aria-label={t("stepsLabel")}>
            <ol className={styles.steps}>
              {STEPS.map((s, i) => {
                const isCurrent = s === step;
                const done = i < n;
                return (
                  <li key={s}>
                    <Link
                      ref={isCurrent ? current : undefined}
                      href={`${base}/${s}`}
                      className={cn(styles.step, isCurrent && styles.stepCurrent)}
                      aria-current={isCurrent ? "step" : undefined}
                    >
                      <span className={cn(styles.num, done && styles.numDone)} aria-hidden="true">
                        {done ? <Icon name="check" size={12} /> : i + 1}
                      </span>
                      {t(`steps.${s}.nav`)}
                      {done && <span className="sr-only">{t("doneSuffix")}</span>}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </header>

      <main className={styles.column}>
        <div className={styles.head}>
          <p className="eyebrow">{t("stepOf", { n: n + 1, total: STEPS.length })}</p>
          <h1 className={`title ${styles.title}`}>{t(`steps.${step}.title`)}</h1>
          <p className="text">{t(`steps.${step}.intro`)}</p>
        </div>
        <div className={styles.body}>{children}</div>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          {prev ? (
            <Link href={prev} className={styles.back}>
              {t("back")}
            </Link>
          ) : (
            <Link href="/app" className={styles.back}>
              {t("back")}
            </Link>
          )}
          {next ? (
            <Link href={next} className={styles.next}>
              {t("next", { step: t(`steps.${STEPS[n + 1]}.nav`) })} <Icon name="arrowRight" size={16} />
            </Link>
          ) : (
            <a href={`/frame/invito/${id}`} target="_blank" rel="noopener" className={styles.next}>
              {t("seePreview")} <Icon name="arrowRight" size={16} />
            </a>
          )}
        </div>
      </footer>
    </div>
  );
}
