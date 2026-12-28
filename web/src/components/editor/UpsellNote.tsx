"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui";
import styles from "./EditorShell.module.css";

const noop = () => () => {};

/**
 * Proposta discreta di passare a Complete, per un Essential già sbloccato o pubblicato
 * (decisione del 28/12/2026). Si chiude con la X e non torna fino alla prossima sessione
 * del browser (sessionStorage: nessun dato che resta sul dispositivo).
 */
export function UpsellNote({ id }: { id: string }) {
  const t = useTranslations("editor.upsell");
  const key = `unfold-upsell-${id}`;
  const stored = useSyncExternalStore(
    noop,
    () => {
      try {
        return sessionStorage.getItem(key) === "1";
      } catch {
        return false;
      }
    },
    () => true,
  );
  const [closed, setClosed] = useState(false);
  if (stored || closed) return null;
  return (
    <aside className={styles.upsell} aria-label={t("label")}>
      <p className={styles.upsellText}>
        {t("text")}{" "}
        <Link href={`/app/inviti/${id}/complete`} className={styles.upsellLink}>
          {t("link")}
        </Link>
      </p>
      <button
        type="button"
        className={styles.upsellClose}
        aria-label={t("close")}
        onClick={() => {
          try {
            sessionStorage.setItem(key, "1");
          } catch {
            // Archiviazione non disponibile: si chiude solo per questa pagina.
          }
          setClosed(true);
        }}
      >
        <Icon name="close" size={16} />
      </button>
    </aside>
  );
}
