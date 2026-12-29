"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Icon, Logo } from "@/components/ui";
import { clearDeviceCache } from "@/lib/client/device-cache";
import { cn } from "@/lib/cn";
import { isStep, STEPS, type Step } from "@/lib/editor/steps";
import { useEditor } from "./EditorContext";
import styles from "./EditorShell.module.css";
import { LivePreview } from "./LivePreview";
import { UpgradeScreen } from "./UpgradeScreen";
import { UpsellNote } from "./UpsellNote";

/** Da questa larghezza l'editor diventa quello da computer (D4-Desktop-Editor). Uguale al CSS. */
const DESKTOP = "(min-width: 1100px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
/** Sul telefono l'anteprima dal vivo non si carica proprio. */
function useDesktop() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(DESKTOP).matches, () => false);
}

/**
 * Struttura dell'editor. Telefono (D4-Editor): fascia verde con i passi, contenuto, Indietro/Avanti.
 * Computer (D4-Desktop-Editor): passi a sinistra, campi al centro, anteprima dal vivo a destra.
 */
export function EditorShell({ children }: { children: ReactNode }) {
  const t = useTranslations("editor");
  const segment = useSelectedLayoutSegment();
  const step: Step = segment && isStep(segment) ? segment : "giorni";
  const n = STEPS.indexOf(step);
  const { id, content, product, templateName, status, savedAt, pendingUpgrade, resolveUpgrade, unlocked } = useEditor();
  const format = useFormatter();
  const desktop = useDesktop();
  const base = `/app/inviti/${id}/modifica`;
  // Save the Date e Pop-Up: un giorno solo, quindi il primo passo è "Quando e dove".
  const label = (s: Step, k: "nav" | "title" | "intro") => t(product !== "invitation" && t.has(`stepsExtra.${s}.${k}`) ? `stepsExtra.${s}.${k}` : `steps.${s}.${k}`);
  const current = useRef<HTMLAnchorElement>(null);

  // La bozza ora è sul server: il promemoria di "Si comincia" non serve più.
  useEffect(() => clearDeviceCache(), []);

  // Il passo attivo resta visibile nella fila dei passi.
  useEffect(() => {
    current.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [step]);

  if (pendingUpgrade) {
    return <UpgradeScreen reason={pendingUpgrade.reason} locked={unlocked} upgradeHref={`/app/inviti/${id}/complete`} onUpgrade={() => resolveUpgrade(true)} onStay={() => resolveUpgrade(false)} />;
  }

  const couple = content.couple ?? { partner1: "", partner2: "" };
  const statusText = {
    idle: t("status.saved"),
    saving: t("status.saving"),
    saved: t("status.saved"),
    error: t("status.error"),
    conflict: t("status.conflict"),
  }[status];
  const deskStatus =
    status === "saved" && savedAt ? t("desktop.savedAt", { time: format.dateTime(savedAt, { hour: "2-digit", minute: "2-digit" }) }) : statusText;
  const previewHref = `/app/inviti/${id}/anteprima?da=${step}`;
  const prev = n > 0 ? `${base}/${STEPS[n - 1]}` : null;
  const next = n < STEPS.length - 1 ? `${base}/${STEPS[n + 1]}` : null;

  return (
    <div className={styles.editor}>
      <header className={styles.deskBar}>
        <Link href="/app" className={styles.deskLogo} aria-label={t("exit")}>
          <Logo />
        </Link>
        <p className={styles.deskNames}>
          {couple.partner1} &amp; {couple.partner2}
        </p>
        <p className={cn(styles.deskStatus, (status === "error" || status === "conflict") && styles.deskStatusBad)} role="status" aria-live="polite">{deskStatus}</p>
        <Link href={previewHref} className={styles.deskPreview}>
          {t("desktop.fullPreview")}
        </Link>
        <Link href={`/app/inviti/${id}/pubblica`} className={styles.deskPublish}>
          {t("desktop.publish")} <Icon name="arrowRight" size={16} />
        </Link>
      </header>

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
            <Link href={previewHref} className={styles.preview}>
              {t("preview")}
            </Link>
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
                      {label(s, "nav")}
                      {done && <span className="sr-only">{t("doneSuffix")}</span>}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </header>

      <div className={styles.layout}>
        <nav className={styles.side} aria-label={t("stepsLabel")}>
          <p className={`eyebrow ${styles.sideEyebrow}`}>{t("desktop.yourInvite")}</p>
          <ol className={styles.sideSteps}>
            {STEPS.map((s, i) => {
              const isCurrent = s === step;
              const done = i < n;
              return (
                <li key={s}>
                  <Link href={`${base}/${s}`} className={cn(styles.sideStep, isCurrent && styles.sideStepCurrent)} aria-current={isCurrent ? "step" : undefined}>
                    <span className={cn(styles.sideNum, done && styles.sideNumDone)} aria-hidden="true">
                      {done ? <Icon name="check" size={12} /> : i + 1}
                    </span>
                    {label(s, "nav")}
                    {done && <span className="sr-only">{t("doneSuffix")}</span>}
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>

        <main className={styles.column}>
          <div className={styles.head}>
            <p className="eyebrow">{t("stepOf", { n: n + 1, total: STEPS.length })}</p>
            <h1 className={`title ${styles.title}`}>{label(step, "title")}</h1>
            <p className="text">
              {label(step, "intro")}
              {desktop && <span className={styles.liveHint}> {t("desktop.liveHint")}</span>}
            </p>
          </div>
          <div className={styles.body}>
            {unlocked && content.tier === "essential" && <UpsellNote id={id} />}
            {children}
          </div>
        </main>

        {desktop && <LivePreview />}
      </div>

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
              {t("next", { step: label(STEPS[n + 1], "nav") })} <Icon name="arrowRight" size={16} />
            </Link>
          ) : (
            <Link href={previewHref} className={styles.next}>
              {t("seePreview")} <Icon name="arrowRight" size={16} />
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
