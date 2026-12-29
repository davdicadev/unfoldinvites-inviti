"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { sendReview } from "@/lib/launch/actions";
import { REVIEW_MAX, REVIEW_MIN } from "@/lib/launch/review-rules";
import styles from "../privacy/page.module.css";

export function ReviewForm({ id, sent }: { id: string; sent: boolean }) {
  const t = useTranslations("review");
  const [done, setDone] = useState(sent);
  const [body, setBody] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<"short" | "consent" | "failed" | null>(null);
  const [pending, start] = useTransition();

  if (done)
    return (
      <p role="status" className={styles.text}>
        {t("thanks")}
      </p>
    );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (body.trim().length < REVIEW_MIN) return setError("short");
    if (!consent) return setError("consent");
    setError(null);
    start(async () => {
      const res = await sendReview(id, body, true).catch(() => null);
      if (res?.ok) setDone(true);
      else setError("failed");
    });
  };
  return (
    <form onSubmit={submit} className={styles.form} noValidate>
      <label className={styles.cardTitle} htmlFor="parere">
        {t("label")}
      </label>
      <textarea id="parere" className={styles.textarea} rows={6} maxLength={REVIEW_MAX} value={body} onChange={(e) => setBody(e.target.value)} aria-describedby={error ? "parere-errore" : undefined} />
      <label className={styles.check}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>{t("consent")}</span>
      </label>
      {error && (
        <p id="parere-errore" role="alert" className={styles.alert}>
          {t(`errors.${error}`)}
        </p>
      )}
      <Button type="submit" block loading={pending}>
        {t("cta")}
      </Button>
      <p className={styles.text}>{t("note")}</p>
    </form>
  );
}
