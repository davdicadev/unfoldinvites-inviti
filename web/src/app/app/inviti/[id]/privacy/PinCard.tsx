"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button, Switch } from "@/components/ui";
import { setPin, type PinResult } from "@/lib/invitations/pin-actions";
import styles from "./page.module.css";

/** apply: come si salva; nell'editor passa dalla coda dei salvataggi della bozza. */
export function PinCard({ id, initial, apply }: { id: string; initial: string | null; apply?: (mode: "new" | "off") => Promise<PinResult | null> }) {
  const t = useTranslations("privacy");
  const [pin, setValue] = useState(initial);
  const [message, setMessage] = useState<"on" | "changed" | "off" | "failed" | null>(null);
  const [pending, start] = useTransition();

  const run = (mode: "new" | "off", done: "on" | "changed" | "off") =>
    start(async () => {
      const res = await (apply ? apply(mode) : setPin(id, mode)).catch(() => null);
      if (res?.ok) setValue(res.pin);
      setMessage(res?.ok ? done : "failed");
    });

  return (
    <section className={styles.card}>
      <div className={styles.row}>
        <h2 className={styles.cardTitle}>{t("pinTitle")}</h2>
        <Switch checked={!!pin} label={t("pinTitle")} disabled={pending} onChange={(on) => run(on ? "new" : "off", on ? "on" : "off")} />
      </div>
      <p className={styles.text}>{t("pinText")}</p>
      {pin && (
        <div className={styles.row}>
          <p className={styles.pin}>{pin}</p>
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => run("new", "changed")}>
            {t("change")}
          </Button>
        </div>
      )}
      <p role="status" className={styles.text}>
        {message && t(`message.${message}`)}
      </p>
    </section>
  );
}
