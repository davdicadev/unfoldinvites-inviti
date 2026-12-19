"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Button, Icon } from "@/components/ui";
import styles from "./UpgradeScreen.module.css";

export type UpgradeReason = { kind: "days" } | { kind: "languages" } | { kind: "section"; name: string };

type Props = {
  reason: UpgradeReason;
  onUpgrade: () => void;
  onStay: () => void;
};

/**
 * Schermata che spiega la versione Complete, quando chi ha scelto Essential
 * seleziona una funzione Complete. È una schermata intera, non un popup:
 * "Passa a Complete" tiene la scelta, "Resto su Essential" la annulla.
 */
export function UpgradeScreen({ reason, onUpgrade, onStay }: Props) {
  const t = useTranslations("upgrade");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onStay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStay]);

  const features = t.raw("features") as string[];
  const lead = reason.kind === "section" ? t("lead.section", { name: reason.name }) : t(`lead.${reason.kind}`);

  return (
    <section className={styles.screen} aria-labelledby="upgrade-title">
      <div className={styles.band}>
        <div className={styles.column}>
          <div className={styles.header}>
            <button type="button" className={styles.back} onClick={onStay} aria-label={t("stay")}>
              <Icon name="arrowLeft" size={18} />
            </button>
          </div>
          <div className={styles.hero}>
            <p className="eyebrow eyebrow-light">{t("eyebrow")}</p>
            <h1 id="upgrade-title" ref={heading} tabIndex={-1} className={`title ${styles.title}`}>
              {t("titleStart")} <em>{t("titleEmphasis")}</em>
            </h1>
            <p className={styles.lead}>{lead}</p>
          </div>
        </div>
      </div>

      <div className={styles.column}>
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>{t("includesTitle")}</h2>
          <ul className={styles.list}>
            {features.map((f) => (
              <li key={f}>
                <span className={styles.check} aria-hidden="true">
                  <Icon name="check" size={14} />
                </span>
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.actions}>
          <Button block onClick={onUpgrade}>
            {t("upgrade")}
          </Button>
          <Button block variant="secondary" onClick={onStay}>
            {t("stay")}
          </Button>
          <p className={styles.note}>{t("note")}</p>
        </div>
      </div>
    </section>
  );
}
