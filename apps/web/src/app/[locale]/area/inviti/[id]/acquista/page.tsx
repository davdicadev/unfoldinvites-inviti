import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WaitlistForm } from "./WaitlistForm";
import { SiteHeader } from "@/components/SiteHeader";
import { loadInvitation } from "@/lib/wizard/server";

export const metadata: Metadata = { robots: { index: false } };

/** "Acquista" nell'MVP: lista d'attesa. Il click si registra dal pulsante, non qui (il precaricamento dei link lo falserebbe). */
export default async function BuyPage({ params }: PageProps<"/[locale]/area/inviti/[id]/acquista">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const inv = await loadInvitation(id);
  if (!inv) notFound();
  const t = await getTranslations("waitlist");
  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main narrow">
        <section className="scallop-card" aria-labelledby="title">
          <p className="caps">{t("eyebrow")}</p>
          <h1 id="title" className="title">{t("title")}</h1>
          <p className="text">{t("intro")}</p>
          <WaitlistForm id={id} />
        </section>
      </main>
    </>
  );
}
