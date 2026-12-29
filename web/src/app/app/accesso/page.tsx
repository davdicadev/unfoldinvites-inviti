import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { LanguageSwitch } from "@/components/auth/LanguageSwitch";
import styles from "@/components/auth/AuthScreen.module.css";
import { LoginForm } from "@/components/auth/LoginForm";
import { Card, Icon, Logo } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { safeNextPath } from "@/lib/auth/next-path";
import { legalUrls } from "@/lib/site/urls";
import { getCurrentUser } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("login");
  return { title: t("metaTitle") };
}

export default async function LoginPage({ searchParams }: PageProps<"/app/accesso">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null, "/app");

  // Già dentro: niente da fare qui.
  if (await getCurrentUser()) redirect(next);

  const t = await getTranslations("login");
  const tDelete = await getTranslations("delete");
  const legal = legalUrls((await getLocale()) as Locale);

  return (
    <div className={styles.page}>
      <div className={styles.band}>
        <svg className={styles.ornament} viewBox="0 0 200 200" fill="none" aria-hidden="true">
          <circle cx="100" cy="100" r="98" stroke="#FFFFFF" strokeWidth="0.6" />
          <path
            d="M100 2 C 130 60, 170 70, 198 100 C 170 130, 130 140, 100 198 C 70 140, 30 130, 2 100 C 30 70, 70 60, 100 2 Z"
            stroke="#FFFFFF"
            strokeWidth="0.6"
          />
        </svg>
        <div className={styles.column}>
          <header className={styles.header}>
            <Logo onDark />
            <LanguageSwitch pathname="/app/accesso" searchParams={params} />
          </header>
          <div className={styles.hero}>
            <p className="eyebrow eyebrow-light">{t("eyebrow")}</p>
            <h1 className={`title ${styles.heroTitle}`}>
              {t("titleStart")} <em>{t("titleEmphasis")}</em>
            </h1>
            <p className={styles.heroText}>{t("intro")}</p>
          </div>
        </div>
      </div>

      <main className={styles.column}>
        <Card variant="raised" padded={false} className={styles.card}>
          {params.addio && <p role="status" className={styles.goodbye}>{tDelete("goodbye")}</p>}
          <LoginForm next={next} sitekey={process.env.OTP_TURNSTILE_SITEKEY} />
        </Card>
        <ul className={styles.benefits}>
          <li>
            <span className={styles.check}>
              <Icon name="check" size={14} strokeWidth={2.2} />
            </span>
            {t("benefitFree")}
          </li>
          <li>
            <span className={styles.check}>
              <Icon name="check" size={14} strokeWidth={2.2} />
            </span>
            {t("benefitGift")}
          </li>
        </ul>
      </main>

      <p className={`${styles.column} ${styles.legal}`}>
        {t.rich("legal", {
          terms: (c) => <a href={legal.terms}>{c}</a>,
          privacy: (c) => <Link href="/app/informativa">{c}</Link>,
        })}
      </p>
    </div>
  );
}
