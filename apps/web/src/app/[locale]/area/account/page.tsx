import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/SiteHeader";
import { Link, redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { DeleteAccount } from "./DeleteAccount";
import "@/styles/wizard.css";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountPage({ params }: PageProps<"/[locale]/area/account">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect({ href: { pathname: "/accedi", query: { next: "/area/account" } }, locale });
  const t = await getTranslations("account");
  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main narrow">
        <Link href="/area" className="link-serif">‹ {t("back")}</Link>
        <div className="page-head">
          <h1 className="title">{t("title")}</h1>
          <p className="lead">{user!.email}</p>
        </div>
        <section className="card account-card" aria-labelledby="data">
          <h2 id="data" className="step__h2">{t("dataTitle")}</h2>
          <p className="text">{t("dataText")}</p>
          <a className="pill pill-outline" href="/area/account/export" download data-testid="export">{t("download")}</a>
        </section>
        <section className="card account-card" aria-labelledby="del">
          <h2 id="del" className="step__h2">{t("deleteTitle")}</h2>
          <p className="text">{t("deleteText")}</p>
          <DeleteAccount />
        </section>
        <p className="small">{t("privacy")} <Link href="/privacy">{t("privacyLink")}</Link></p>
      </main>
    </>
  );
}
