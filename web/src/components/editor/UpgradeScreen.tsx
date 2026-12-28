"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button, ButtonLink, Icon } from "@/components/ui";
import { formatPrice, PRICES, UPGRADE_PRICE } from "@/lib/pricing";
import styles from "./UpgradeScreen.module.css";

export type UpgradeReason = { kind: "days" } | { kind: "languages" } | { kind: "music" } | { kind: "section"; name: string };

type Props = {
  reason: UpgradeReason;
  onUpgrade: () => void;
  /** Essential già sbloccato con un codice: non si passa a Complete dall'editor. */
  locked?: boolean;
  /** Con locked: la pagina per passare a Complete pagando la differenza. */
  upgradeHref?: string;
  onStay: () => void;
};

/**
 * Schermata che spiega la versione Complete, quando chi ha scelto Essential
 * seleziona una funzione Complete. È una schermata intera, non un popup.
 * Confronta funzioni e prezzi delle due versioni, così la scelta è chiara:
 * "Passa a Complete" tiene la scelta, "Resto su Essential" la annulla.
 */
type Row = { label: string; essential: string; complete: string };
export function UpgradeScreen({ reason, onUpgrade, onStay, locked = false, upgradeHref }: Props) {
  const t = useTranslations("upgrade");
  const locale = useLocale();
  const essentialPrice = formatPrice(PRICES.invitation.essential, locale);
  const completePrice = formatPrice(PRICES.invitation.complete, locale);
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

  const rows = t.raw("rows") as Row[];
  const cell = (v: string) =>
    v === "yes" ? (
      <>
        <span className={styles.yes} aria-hidden="true">
          <Icon name="check" size={14} />
        </span>
        <span className="sr-only">{t("included")}</span>
      </>
    ) : v === "no" ? (
      <>
        <span className={styles.no} aria-hidden="true">–</span>
        <span className="sr-only">{t("notIncluded")}</span>
      </>
    ) : v.startsWith("extra:") ? (
      // Save the Date e Pop-Up: con Essential si comprano a parte.
      t("separately", { price: formatPrice(PRICES[v.slice(6) as "save_the_date" | "save_the_date_popup"], locale) })
    ) : (
      v
    );
  const lead = reason.kind === "section" ? t("lead.section", { name: reason.name }) : t(`lead.${reason.kind}`);

  return (
    <section className={styles.screen} aria-labelledby="upgrade-title">
      <div className={styles.band}>
        <div className={styles.column}>
          <div className={styles.header}>
            <button type="button" className={styles.back} onClick={onStay} aria-label={t("backLabel")}>
              <Icon name="arrowLeft" size={18} />
            </button>
          </div>
          <div className={styles.hero}>
            <p className="eyebrow eyebrow-light">{t("eyebrow")}</p>
            <h1 id="upgrade-title" ref={heading} tabIndex={-1} className={`title ${styles.title}`}>
              {t("titleStart")} <em>{t("titleEmphasis")}</em>
            </h1>
            <p className={styles.lead}>{lead}</p>
            <p className={styles.bundle}>
              <Icon name="envelope" size={18} />
              <span>{t("bundle")}</span>
            </p>
          </div>
        </div>
      </div>

      <div className={styles.column}>
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>{t("compareTitle")}</h2>
          <table className={styles.table}>
            <caption className="sr-only">{t("compareCaption")}</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">{t("feature")}</span>
                </th>
                <th scope="col">Essential</th>
                <th scope="col" className={styles.highlight}>
                  Complete
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <th scope="row">{r.label}</th>
                  <td>{cell(r.essential)}</td>
                  <td className={styles.highlight}>{cell(r.complete)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">
                  {t("price")}
                  <span className={styles.priceNote}>{t("priceNote")}</span>
                </th>
                <td className={styles.price}>{essentialPrice}</td>
                <td className={`${styles.price} ${styles.highlight}`}>{completePrice}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className={styles.actions}>
          {locked ? (
            <>
              {upgradeHref && (
                <ButtonLink href={upgradeHref} block>
                  {t("lockedUpgrade", { price: formatPrice(UPGRADE_PRICE, locale) })}
                </ButtonLink>
              )}
              <Button block variant="secondary" onClick={onStay}>
                {t("lockedBack")}
              </Button>
              <p className={styles.note}>{t("lockedNote", { price: formatPrice(UPGRADE_PRICE, locale) })}</p>
            </>
          ) : (
            <>
              <Button block onClick={onUpgrade}>
                {t("upgrade", { price: completePrice })}
              </Button>
              <Button block variant="secondary" onClick={onStay}>
                {t("stay", { price: essentialPrice })}
              </Button>
              <p className={styles.note}>{t("note")}</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
