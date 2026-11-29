import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CodeForm } from "./CodeForm";
import { Icon } from "@/components/Icon";
import { SiteHeader } from "@/components/SiteHeader";
import { redirect } from "@/i18n/navigation";
import { safeNextPath } from "@/lib/auth/redirect";
import { OTP_EMAIL_COOKIE } from "@/lib/auth/state";

export const metadata: Metadata = { robots: { index: false } };

export default async function CodePage({ params, searchParams }: PageProps<"/[locale]/accedi/codice">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const email = (await cookies()).get(OTP_EMAIL_COOKIE)?.value;
  if (!email) redirect({ href: "/accedi", locale });
  const next = safeNextPath((await searchParams).next?.toString(), "");
  const t = await getTranslations("auth.code");

  return (
    <>
      <SiteHeader />
      <main id="main" className="main narrow">
        <section className="scallop-card" aria-labelledby="title">
          <span className="icon-badge"><Icon name="key" size={28} /></span>
          <p className="caps">{t("eyebrow")}</p>
          <h1 id="title" className="title">{t("title")}</h1>
          <p className="text">{t.rich("intro", { email: email!, b: (c) => <strong>{c}</strong> })}</p>
          <CodeForm next={next} />
        </section>
        <p className="notice"><Icon name="clock" size={20} /><span>{t("spamHint")}</span></p>
      </main>
    </>
  );
}
