"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import styles from "./page.module.css";

/** "Regalate un invito": condivisione del telefono dove c'è, altrimenti il messaggio si copia. */
export function GiftBlock({ url, friends }: { url: string; friends: number }) {
  const t = useTranslations("gift");
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const text = t("message", { url });
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ text }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      window.prompt(t("manual"), url);
    }
  };
  return (
    <section id="regalo" className={styles.gift} aria-labelledby="regalo-titolo">
      <p className="eyebrow">{t("eyebrow")}</p>
      <h2 id="regalo-titolo" className={`title ${styles.giftTitle}`}>
        {t("title")}
      </h2>
      <p>{t("text")}</p>
      {friends > 0 && <p className={styles.giftFriends}>{t("friends", { n: friends })}</p>}
      <Button variant="light" block onClick={share}>
        {t("cta")}
      </Button>
      <p role="status">{copied && t("copied")}</p>
    </section>
  );
}
