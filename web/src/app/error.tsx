"use client";

import { useTranslations } from "next-intl";
import { Button, ButtonLink, Logo } from "@/components/ui";
import styles from "@/components/ui/Message.module.css";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("crash");
  return (
    <main className={styles.page}>
      <Logo className={styles.logo} />
      <h1 className="title">{t("title")}</h1>
      <p className={styles.text}>{t("text")}</p>
      <div className={styles.actions}>
        <Button onClick={reset}>{t("retry")}</Button>
        <ButtonLink href="/app" variant="secondary">
          {t("home")}
        </ButtonLink>
      </div>
    </main>
  );
}
