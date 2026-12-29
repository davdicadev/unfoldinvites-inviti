"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button, Icon } from "@/components/ui";
import { joinWaitlist } from "@/lib/launch/actions";
import styles from "./PublishForm.module.css";

/** Lista d'attesa senza uscire dall'app: email e data del matrimonio ci sono già. */
export function WaitlistForm({ id, email, joined, privacyUrl, termsUrl }: { id: string; email: string; joined: boolean; privacyUrl: string; termsUrl: string }) {
  const t = useTranslations("waitlist");
  const [done, setDone] = useState(joined);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<"consent" | "failed" | null>(null);
  const [pending, start] = useTransition();

  if (done)
    return (
      <p role="status" className={styles.valid}>
        <Icon name="check" size={16} /> <span>{t("joined", { email })}</span>
      </p>
    );
  const join = () => {
    if (!consent) return setError("consent");
    setError(null);
    start(async () => {
      const res = await joinWaitlist(id, true).catch(() => null);
      if (res?.ok) setDone(true);
      else setError("failed");
    });
  };
  return (
    <>
      <label className={styles.consent}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>
          {t.rich("consent", {
            privacy: (c) => (
              <a href={privacyUrl} target="_blank" rel="noopener">
                {c}
              </a>
            ),
            terms: (c) => (
              <a href={termsUrl} target="_blank" rel="noopener">
                {c}
              </a>
            ),
          })}
        </span>
      </label>
      <Button block loading={pending} onClick={join}>
        {t("cta", { email })}
      </Button>
      {error && (
        <p role="alert" className={styles.error}>
          {t(`errors.${error}`)}
        </p>
      )}
    </>
  );
}
