import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import styles from "./AuthScreen.module.css";

type Props = { pathname: string; searchParams: Record<string, string | string[] | undefined> };

/** "IT · EN": porta alla stessa pagina nell'altra lingua (?lang=), mantenendo gli altri parametri. */
export async function LanguageSwitch({ pathname, searchParams }: Props) {
  const locale = await getLocale();
  const t = await getTranslations("common");
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) {
    if (k !== "lang" && typeof v === "string") params.set(k, v);
  }
  params.set("lang", locale === "it" ? "en" : "it");
  return (
    <Link href={`${pathname}?${params}`} prefetch={false} className={styles.lang} aria-label={t("languageSwitchLabel")} hrefLang={locale === "it" ? "en" : "it"}>
      {t("languageSwitch")}
    </Link>
  );
}
