import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadInvitation } from "@/lib/wizard/server";
import { ReviewForm } from "./ReviewForm";
import "@/styles/wizard.css";

export const metadata: Metadata = { robots: { index: false } };

export default async function ReviewPage({ params }: PageProps<"/[locale]/area/inviti/[id]/recensione">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const inv = await loadInvitation(id);
  if (!inv || inv.status !== "published") notFound();
  const t = await getTranslations("review");
  const supabase = await createClient();
  const { data: existing } = await supabase.from("reviews").select("status").eq("invitation_id", id).maybeSingle();
  const { partner1, partner2 } = inv.content.couple;
  const city = (inv.content as { event?: { city?: string } }).event?.city;
  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main narrow">
        <section className="scallop-card" aria-labelledby="title">
          <p className="caps">{t("eyebrow")}</p>
          <h1 id="title" className="title">{t("title")}</h1>
          {existing ? (
            <div className="panel panel--sage" role="status" data-testid="review-done">
              <p className="text">{existing.status === "approved" ? t("published") : t("thanks")}</p>
            </div>
          ) : (
            <>
              <p className="text">{t("intro")}</p>
              <ReviewForm invitationId={id} defaultName={[`${partner1} e ${partner2}`, city].filter(Boolean).join(" · ")} />
            </>
          )}
          <Link href="/area" className="link-serif">{t("back")}</Link>
        </section>
      </main>
    </>
  );
}
