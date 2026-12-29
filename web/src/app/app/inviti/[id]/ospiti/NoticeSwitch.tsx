"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Switch } from "@/components/ui";
import { setNotice } from "@/lib/invitations/notice-actions";
import styles from "./page.module.css";

export function NoticeSwitch({ id, initial }: { id: string; initial: boolean }) {
  const t = useTranslations("guests.notice");
  const [on, setOn] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const change = (next: boolean) =>
    start(async () => {
      const res = await setNotice(id, next).catch(() => null);
      if (res?.ok) setOn(next);
      setFailed(!res?.ok);
    });
  return (
    <section className={styles.notice}>
      <div>
        <h2>{t("title")}</h2>
        <p>{t("text")}</p>
        {failed && <p role="alert">{t("failed")}</p>}
      </div>
      <Switch checked={on} label={t("title")} disabled={pending} onChange={change} />
    </section>
  );
}
