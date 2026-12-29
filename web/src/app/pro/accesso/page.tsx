import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { LanguageSwitch } from "@/components/auth/LanguageSwitch";
import styles from "@/components/auth/AuthScreen.module.css";
import { LoginForm } from "@/components/auth/LoginForm";
import { Card, Icon, Logo } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { safeNextPath } from "@/lib/auth/next-path";
import { legalUrls } from "@/lib/site/urls";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Unfold Pro" };

/** Ingresso di Unfold Pro: come WP-Benvenuto, ma prima l'accesso con il codice via email. */
export default async function ProLoginPage({ searchParams }: PageProps<"/pro/accesso">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null, "/pro");
  if (await getCurrentUser()) redirect(next);
  const t = await getTranslations("pro.login");
  const tl = await getTranslations("login");
  const legal = legalUrls((await getLocale()) as Locale);
  return (
    <div className={`${styles.page} ${styles.pro}`}>
      <div className={styles.band}>
        <div className={styles.column}>
          <header className={styles.header}>
            <Logo onDark pro />
            <LanguageSwitch pathname="/pro/accesso" searchParams={params} />
          </header>
          <div className={styles.hero}>
            <p className="eyebrow eyebrow-light">{t("eyebrow")}</p>
            <h1 className={`title ${styles.heroTitle}`}>
              {t("titleStart")} <em>{t("titleEmphasis")}</em>
            </h1>
            <ul className={styles.points}>
              {(["benefit1", "benefit2", "benefit3"] as const).map((k) => (
                <li key={k}>
                  <Icon name="check" size={16} strokeWidth={2.2} />
                  {t(k)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <main className={styles.column}>
        <Card variant="raised" padded={false} className={styles.card}>
          <LoginForm next={next} title={t("title")} sitekey={process.env.OTP_TURNSTILE_SITEKEY} />
        </Card>
        <p className={styles.other}>
          <Link href="/app/accesso">{t("couples")}</Link>
        </p>
      </main>
      <p className={`${styles.column} ${styles.legal}`}>
        {tl.rich("legal", {
          terms: (c) => <a href={legal.terms}>{c}</a>,
          privacy: (c) => <Link href="/app/informativa">{c}</Link>,
        })}
      </p>
    </div>
  );
}
