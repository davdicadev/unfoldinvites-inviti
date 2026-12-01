"use client";

import type { ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { isStep, STEPS, type Step } from "@/lib/wizard/steps";
import { productText } from "@/lib/product-text";
import { useWizard } from "./WizardContext";

export function WizardShell({ children }: { children: ReactNode }) {
  const t = useTranslations("wizard");
  const segment = useSelectedLayoutSegment();
  const step: Step = segment && isStep(segment) ? segment : "giorni";
  const n = STEPS.indexOf(step);
  const { id, status, savedVersion, activeLang, product } = useWizard();
  const tt = productText(t, product);
  const base = `/area/inviti/${id}`;
  const prev = n > 0 ? `${base}/modifica/${STEPS[n - 1]}` : "/area";
  const next = n < STEPS.length - 1 ? `${base}/modifica/${STEPS[n + 1]}` : `${base}/pubblica`;
  const statusText = { idle: "", saving: t("saving"), saved: t("saved"), error: t("notSaved"), conflict: t("conflict") }[status];

  return (
    <div className="wizard">
      <aside className="wizard__steps" aria-label={t("step", { n: n + 1, total: STEPS.length })}>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s}>
              <Link href={`${base}/modifica/${s}`} aria-current={s === step ? "step" : undefined} className={`wizard__step${i < n ? " is-done" : ""}`}>
                <span className="num">{i + 1}</span>
                {tt(`steps.${s}.nav`)}
              </Link>
            </li>
          ))}
        </ol>
      </aside>

      <div className="wizard__main">
        <header className="wizard__top">
          <Link href="/area" className="icon-btn" aria-label={t("exit")}>×</Link>
          <span className={`wizard__status wizard__status--${status}`} role="status" aria-live="polite">{statusText}</span>
          <Link href={`${base}/anteprima`} className="link-serif">{t("preview")}</Link>
        </header>
        <div className="wizard__head">
          <p className="caps">{t("step", { n: n + 1, total: STEPS.length })}</p>
          <div className="wizard__bars" aria-hidden="true">
            {STEPS.map((s, i) => <span key={s} className={i <= n ? "is-on" : ""} />)}
          </div>
          <h1 className="title">{tt(`steps.${step}.title`)}</h1>
          <p className="lead">{tt(`steps.${step}.subtitle`)}</p>
        </div>
        <div className="wizard__body">{children}</div>
        <nav className="wizard__nav" aria-label={t("step", { n: n + 1, total: STEPS.length })}>
          <Link href={prev} className="wizard__back" aria-label={t("back")}>‹</Link>
          <Link href={next} className="wizard__next">{t(`steps.${step}.next`)} →</Link>
        </nav>
      </div>

      <section className="wizard__preview" aria-label={t("livePreview")}>
        <div className="phone">
          <iframe key={`${savedVersion}-${activeLang}`} title={t("livePreview")} src={`/frame/invito/${id}?open=1&lang=${activeLang}`} loading="lazy" />
        </div>
      </section>
    </div>
  );
}
