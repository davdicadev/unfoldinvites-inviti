import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  return (
    <>
      <SiteHeader />
      <main id="main" className="main">
        <section className="hero">
          <p className="caps">{t("eyebrow")}</p>
          <h1 className="title-xl">{t("title")}</h1>
          <p className="lead">{t("subtitle")}</p>
          <div className="hero-actions">
            <Link href="/catalogo" className="pill">{t("start")}</Link>
            <Link href="/area" className="link-serif">{t("login")}</Link>
          </div>
        </section>
      </main>
    </>
  );
}
