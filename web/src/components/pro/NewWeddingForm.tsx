"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { EnvelopePicker } from "@/app/app/inizia/StartForm";
import { Button, Field, Icon } from "@/components/ui";
import { NAME_MAX, PLACE_MAX, todayInRome, type StartField } from "@/lib/invitations/start-rules";
import { createWedding, type NewWeddingState } from "@/lib/pro/actions";
import type { CatalogItem } from "@/lib/templates/catalog";
import { BrandField, WorkFields } from "./AccessFields";
import styles from "./Pro.module.css";

export function NewWeddingForm({ studio, signature, credits, catalog }: { studio: string; signature: string | null; credits: number; catalog: CatalogItem[] }) {
  const t = useTranslations("pro");
  const s = useTranslations("start");
  const [state, action, pending] = useActionState<NewWeddingState, FormData>(createWedding, { errors: {} });
  const [template, setTemplate] = useState(catalog[0]?.id ?? "");
  const err = (k: StartField, max?: number) => {
    const code = state.errors[k];
    return code ? s(`errors.${code}`, { max: max ?? 0 }) : undefined;
  };
  return (
    <div className={styles.new}>
      <header className={styles.newBar}>
        <Link href="/pro" className={styles.back} aria-label={t("new.close")}>
          <Icon name="close" size={18} />
        </Link>
        <strong>{t("new.title")}</strong>
        <span>{studio}</span>
      </header>
      {/* onSubmit: con action={…} React svuoterebbe i campi quando c'è un errore. */}
      <form
        className={styles.newGrid}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          startTransition(() => action(form));
        }}
      >
        <div className={styles.stack}>
          <div>
            <h1 className="title">{t("new.heading")}</h1>
            <p className={styles.note}>{t("new.intro")}</p>
          </div>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{t("new.couple")}</h2>
            <div className={styles.pair}>
              <Field name="partner1" label={t("new.partner1")} maxLength={NAME_MAX} autoComplete="off" error={err("partner1", NAME_MAX)} />
              <Field name="partner2" label={t("new.partner2")} maxLength={NAME_MAX} autoComplete="off" error={err("partner2", NAME_MAX)} />
              <Field name="date" type="date" label={t("new.date")} min={todayInRome()} error={err("date")} />
              <Field name="place" label={t("new.place")} placeholder={t("new.placePlaceholder")} maxLength={PLACE_MAX} autoComplete="off" error={err("place", PLACE_MAX)} />
              <Field className={styles.full} name="email" type="email" label={t("new.email")} placeholder={t("new.emailPlaceholder")} maxLength={254} autoComplete="off" error={state.errors.email && t("errors.email")} />
            </div>
          </section>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{t("new.how")}</h2>
            <WorkFields initial={{ mode: "review", replies: "both" }} />
          </section>
        </div>
        <div className={styles.stack}>
          <section className={`${styles.card} ${styles.envelopeCard}`}>
            <h2 className={styles.cardTitle}>{t("new.envelope")}</h2>
            <EnvelopePicker label={t("new.envelope")} items={catalog} value={template} onChange={setTemplate} tagline={(c) => (s.has(`collections.${c}`) ? s(`collections.${c}`) : "")} />
            <input type="hidden" name="templateId" value={template} />
            {state.errors.templateId && <p className={styles.error}>{s("errors.templateId")}</p>}
          </section>
          <section className={styles.card}>
            <BrandField initial title={t("new.brand")} line={signature || t("brand.curated", { studio })} />
          </section>
          <p className={styles.credit}>{t("new.credit", { n: credits })}</p>
          {(state.failed || Object.keys(state.errors).length > 0) && (
            <p role="alert" className={styles.error}>
              {state.failed ? t("errors.generic") : s("errors.summary")}
            </p>
          )}
          <Button type="submit" block loading={pending}>
            {t("new.submit")} <Icon name="arrowRight" size={16} />
          </Button>
        </div>
      </form>
    </div>
  );
}
