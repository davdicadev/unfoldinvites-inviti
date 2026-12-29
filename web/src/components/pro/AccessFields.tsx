"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Segmented, Switch } from "@/components/ui";
import styles from "./Pro.module.css";

export type AccessValues = { mode: "review" | "edit"; replies: "both" | "studio"; brand: boolean };

/** "Come lavorate con loro" e chi riceve le risposte: uguali nel nuovo invito e nella scheda. */
export function WorkFields({ initial }: { initial: Pick<AccessValues, "mode" | "replies"> }) {
  const t = useTranslations("pro.access");
  const [replies, setReplies] = useState(initial.replies);
  return (
    <>
      <fieldset className={styles.modes}>
        <legend className="sr-only">{t("mode")}</legend>
        {(["review", "edit"] as const).map((m) => (
          <label key={m}>
            <input type="radio" name="mode" value={m} defaultChecked={initial.mode === m} />
            <span>
              <strong>{t(m)}</strong>
              {t(`${m}Text`)}
            </span>
          </label>
        ))}
      </fieldset>
      <div className={styles.group}>
        <span className={styles.label}>{t("replies")}</span>
        <Segmented fit mode="radio" label={t("replies")} options={[{ value: "both", label: t("both") }, { value: "studio", label: t("studio") }]} value={replies} onChange={setReplies} />
        <input type="hidden" name="replies" value={replies} />
      </div>
    </>
  );
}

export function BrandField({ initial, line, title }: { initial: boolean; line: string; title: string }) {
  const t = useTranslations("pro.access");
  const [on, setOn] = useState(initial);
  return (
    <div className={styles.group}>
      <div className={styles.between}>
        <h2 className={styles.cardTitle}>{title}</h2>
        <Switch checked={on} onChange={setOn} label={t("brandSwitch")} />
      </div>
      {on && <input type="hidden" name="brand" value="on" />}
      <p className={styles.signature} aria-hidden={!on} data-off={!on || undefined}>
        {line}
      </p>
      <p className={styles.note}>{t("brandText")}</p>
    </div>
  );
}
