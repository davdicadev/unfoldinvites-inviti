import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ButtonLink, Logo } from "@/components/ui";
import styles from "@/components/ui/Message.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");
  return { title: t("title") };
}

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main className={styles.page}>
      <Logo className={styles.logo} />
      <h1 className="title">{t("title")}</h1>
      <p className={styles.text}>{t("text")}</p>
      <div className={styles.actions}>
        <ButtonLink href="/app">{t("cta")}</ButtonLink>
      </div>
    </main>
  );
}
