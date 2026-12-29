"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, Field, useToast } from "@/components/ui";
import { saveWedding } from "@/lib/pro/actions";
import { BrandField, WorkFields, type AccessValues } from "./AccessFields";
import styles from "./Pro.module.css";

/** "Accessi" (WP-Matrimonio), con la modifica nella stessa scheda. */
export function WeddingAccess({ id, editable, me, line, email, values }: { id: string; editable: boolean; me: string; line: string; email: string; values: AccessValues }) {
  const t = useTranslations("pro");
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    start(async () => {
      const res = await saveWedding(id, form).catch(() => null);
      if (!res?.ok) return setError(res?.error ?? "generic");
      setError(null);
      setEditing(false);
      toast.show(t("wedding.saved"));
    });
  };
  return (
    <section className={styles.card} aria-labelledby="accessi">
      <h2 id="accessi" className={styles.cardTitle}>
        {t("wedding.access")}
      </h2>
      {editing ? (
        <form className={styles.form} onSubmit={save} noValidate>
          <Field name="email" type="email" label={t("new.email")} hint={t("wedding.emailNote")} defaultValue={email} maxLength={254} autoComplete="off" error={error === "email" ? t("errors.email") : undefined} />
          <WorkFields initial={values} />
          <BrandField initial={values.brand} title={t("new.brand")} line={line} />
          {error && error !== "email" && (
            <p role="alert" className={styles.error}>
              {t(`errors.${error}`)}
            </p>
          )}
          <div className={styles.row}>
            <Button type="submit" loading={pending}>
              {t("wedding.save")}
            </Button>
            <Button variant="secondary" onClick={() => setEditing(false)}>
              {t("new.close")}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <dl className={styles.access}>
            <div>
              <dt>{me}</dt>
              <dd>{t("wedding.canEdit")}</dd>
            </div>
            <div>
              <dt>{email || t("wedding.couple")}</dt>
              <dd>{email ? t(values.mode === "edit" ? "wedding.canEditToo" : "wedding.canReview") : "–"}</dd>
            </div>
            <div>
              <dt>{t("wedding.repliesLabel")}</dt>
              <dd>{t(values.replies === "both" ? "wedding.repliesBoth" : "wedding.repliesStudio")}</dd>
            </div>
          </dl>
          {editable && (
            <button type="button" className={styles.textButton} onClick={() => setEditing(true)}>
              {t("wedding.change")}
            </button>
          )}
        </>
      )}
    </section>
  );
}
