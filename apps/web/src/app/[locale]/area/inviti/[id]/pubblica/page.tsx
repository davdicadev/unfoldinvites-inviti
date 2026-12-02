import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { sectionCatalog } from "@unfold/templates";
import { PublishForm } from "./PublishForm";
import { SiteHeader } from "@/components/SiteHeader";
import { PriceTag } from "@/components/PriceTag";
import { getPrices } from "@/lib/prices";
import { productText } from "@/lib/product-text";
import { completePrice, priceKey } from "@/lib/pricing";
import { checkReadiness } from "@/lib/publish/actions";
import { createClient } from "@/lib/supabase/server";
import { loadInvitation } from "@/lib/wizard/server";
import "@/styles/wizard.css";

export const metadata: Metadata = { robots: { index: false } };

export default async function PublishPage({ params }: PageProps<"/[locale]/area/inviti/[id]/pubblica">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const inv = await loadInvitation(id);
  if (!inv) notFound();
  const readiness = (await checkReadiness(id))!;
  const supabase = await createClient();
  const { data: row } = await supabase.from("invitations").select("published_slug, slug_changes").eq("id", id).single();
  const t = await getTranslations("publish");
  const labels = Object.fromEntries(sectionCatalog(inv.template.schema).map((s) => [s.type, s.label]));
  const tier = inv.content.tier ?? "complete";
  const isInvitation = inv.template.product === "invitation";
  const base = (await getPrices())[priceKey(inv.template.product, isInvitation ? tier : null)];
  // Save the Date: prezzo riservato se la coppia ha già pubblicato un invito Complete.
  let price = base;
  let reserved = false;
  if (base && !isInvitation) {
    const { count } = await supabase.from("invitations").select("id", { count: "exact", head: true })
      .eq("product", "invitation").eq("tier", "complete").eq("status", "published");
    const special = count ? completePrice(base.row, base) : null;
    if (special) { price = { ...special, row: base.row }; reserved = true; }
  }
  const tp = await getTranslations("prices");
  const tt = productText(t, inv.template.product);
  const republish = inv.status === "published";

  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main narrow">
        <section className="scallop-card" aria-labelledby="title">
          <p className="caps">{t("eyebrow")}</p>
          <h1 id="title" className="title">{republish ? tt("republishTitle") : tt("title")}</h1>
          <p className="text">{republish ? tt("republishIntro") : tt("intro")}</p>
          <PublishForm
            id={inv.id}
            republish={republish}
            readiness={readiness}
            labels={labels}
            price={price ? <PriceTag price={price} /> : null}
            productName={isInvitation ? `${t("invitation")} ${tier === "essential" ? "Essential" : "Complete"}` : inv.template.product === "save_the_date_popup" ? t("saveTheDatePopup") : t("saveTheDate")}
            priceNote={reserved ? tp("completeYours") : null}
            noSlugText={tt("noSlug")}
            slug={inv.slug}
            publishedSlug={row?.published_slug ?? null}
            slugChanges={row?.slug_changes ?? 0}
          />
        </section>
      </main>
    </>
  );
}
