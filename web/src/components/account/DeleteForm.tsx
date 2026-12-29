"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import type { DeleteResult } from "@/lib/invitations/delete-actions";
import styles from "./DeleteForm.module.css";

/** Conferma in due gesti: la casella e il pulsante. Non si torna indietro, quindi niente scorciatoie. */
export function DeleteForm({ action, confirm, submit }: { action: () => Promise<DeleteResult>; confirm: string; submit: string }) {
  const t = useTranslations("delete");
  const [sure, setSure] = useState(false);
  const [error, setError] = useState<DeleteResult["reason"] | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className={styles.form}>
      <label className={styles.check}>
        <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
        <span>{confirm}</span>
      </label>
      {error && (
        <p className={styles.error} role="alert">
          {t(`errors.${error}`)}
        </p>
      )}
      <Button
        block
        variant="danger"
        disabled={!sure}
        loading={pending}
        onClick={() =>
          start(async () => {
            const res = await action();
            if (res) setError(res.reason);
          })
        }
      >
        {submit}
      </Button>
    </div>
  );
}
