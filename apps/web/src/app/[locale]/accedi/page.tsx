import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { EmailForm } from "./EmailForm";
import { Icon } from "@/components/Icon";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUser } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/redirect";
import { localizedPath } from "@/i18n/locales";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = { robots: { index: false } };

export default async function SignInPage({ params, searchParams }: PageProps<"/[locale]/accedi">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const next = safeNextPath((await searchParams).next?.toString(), localizedPath("/area", locale));
  if (await getCurrentUser()) redirect(next);
  const t = await getTranslations("auth.email");

  return (
    <>
      <SiteHeader />
      <main id="main" className="main narrow">
        <section className="scallop-card" aria-labelledby="title">
          <span className="icon-badge"><Icon name="mail" size={28} /></span>
          <p className="caps">{t("eyebrow")}</p>
          <h1 id="title" className="title">{t("title")}</h1>
          <p className="text">{t("intro")}</p>
          <EmailForm next={next} siteKey={publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
          <p className="small">{t("legal")}</p>
        </section>
      </main>
    </>
  );
}
