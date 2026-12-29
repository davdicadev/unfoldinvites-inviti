"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button, useToast } from "@/components/ui";
import { createPartnerCode } from "@/lib/pro/actions";
import styles from "./Pro.module.css";

export function GiftCode({ disabled }: { disabled: boolean }) {
  const t = useTranslations("pro");
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const create = () => {
    if (!asking) return setAsking(true);
    setAsking(false);
    start(async () => {
      const res = await createPartnerCode().catch(() => null);
      setError(res?.ok ? null : (res?.error ?? "generic"));
      if (res?.ok) toast.show(t("code.giftDone"));
    });
  };
  return (
    <>
      <Button variant="secondary" size="sm" disabled={disabled} loading={pending} onBlur={() => setAsking(false)} onClick={create}>
        {t(asking ? "code.giftConfirm" : "code.giftCta")}
      </Button>
      {(error || disabled) && (
        <p role={error ? "alert" : undefined} className={error ? styles.error : styles.note}>
          {t(`errors.${error ?? "noCredits"}`)}
        </p>
      )}
    </>
  );
}
