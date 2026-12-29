import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Fragment } from "react";
import { Logo } from "@/components/ui";
import { platformPrivacy } from "@/content/platform-privacy";
import type { Locale } from "@/i18n/config";
import { legalUrls } from "@/lib/site/urls";
import styles from "./page.module.css";

const EMAIL = "ciao@unfoldinvites.com";

async function doc() {
  const locale = (await getLocale()) as Locale;
  return { locale, text: platformPrivacy[locale === "en" ? "en" : "it"] };
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await doc()).text.title };
}

/** Dati e cookie della piattaforma. Pubblica: la aprono anche gli ospiti dal modulo dell'invito. */
export default async function PlatformPrivacyPage() {
  const { locale, text } = await doc();
  const t = await getTranslations("platformPrivacy");
  const rich = (s: string) =>
    s.split(/(\{email\}|\{site\})/).map((part, i) => (
      <Fragment key={i}>
        {part === "{email}" ? <a href={`mailto:${EMAIL}`}>{EMAIL}</a> : part === "{site}" ? <a href={legalUrls(locale).privacy}>{t("site")}</a> : part}
      </Fragment>
    ));
  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <Link href="/app" className={styles.logo}>
          <Logo />
        </Link>
      </header>
      <main className={styles.main}>
        <div className={styles.head}>
          <h1 className={`title ${styles.title}`}>{text.title}</h1>
          <p className={styles.updated}>{text.updated}</p>
          <p>{text.intro}</p>
        </div>
        <nav className={styles.index} aria-label={text.index}>
          <ul>
            {text.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.h}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.text}>
          {text.sections.map((s) => (
            <section key={s.id} id={s.id}>
              <h2>{s.h}</h2>
              {s.p?.map((p) => <p key={p}>{rich(p)}</p>)}
              {s.list && (
                <ul>
                  {s.list.map((li) => (
                    <li key={li}>{rich(li)}</li>
                  ))}
                </ul>
              )}
              {s.after?.map((p) => <p key={p}>{rich(p)}</p>)}
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
