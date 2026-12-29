"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui";
import { QrCode } from "./QrCode";
import styles from "./page.module.css";

export function ShareCard({ id, product, url, label, pin }: { id: string; /** Nome del prodotto, se non è l'invito. */ product: string | null; url: string; label: string; pin: string | null }) {
  const t = useTranslations("published");
  const [copied, setCopied] = useState(false);
  const text = pin ? t(product ? "extraShareTextPin" : "shareTextPin", { url, pin, product: product ?? "" }) : t(product ? "extraShareText" : "shareText", { url, product: product ?? "" });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Appunti non disponibili: il link resta selezionabile.
    }
  };

  return (
    <section className={styles.card} aria-label={t("linkLabel")}>
      <div className={styles.linkRow}>
        <a href={url} className={styles.link} target="_blank" rel="noopener">
          {label}
        </a>
        <button type="button" className={styles.copy} onClick={copy}>
          {t("copy")}
        </button>
      </div>
      <p role="status" className={styles.copied}>
        {copied ? t("copied") : ""}
      </p>
      <ul className={styles.share}>
        <li>
          <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener">
            <span className={styles.shareIcon}>
              <Icon name="chat" size={20} />
            </span>
            {t("whatsapp")}
          </a>
        </li>
        <li>
          <a href={`mailto:?subject=${encodeURIComponent(product ?? t("emailSubject"))}&body=${encodeURIComponent(text)}`}>
            <span className={styles.shareIcon}>
              <Icon name="mail" size={20} />
            </span>
            {t("email")}
          </a>
        </li>
        <li>
          <QrCode url={url} name={label.split("/").pop() ?? "invito"} />
        </li>
        <li>
          <Link href={`/app/inviti/${id}/privacy`}>
            <span className={styles.shareIcon}>
              <Icon name="lock" size={20} />
            </span>
            {pin ? `PIN ${pin}` : "PIN"}
          </Link>
        </li>
      </ul>
      <p className={styles.tip}>{t("tip")}</p>
    </section>
  );
}
