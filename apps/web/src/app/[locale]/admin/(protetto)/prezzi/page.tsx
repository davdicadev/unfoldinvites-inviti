import { notFound } from "next/navigation";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { PriceForm } from "./PriceForm";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import type { PriceRow } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import "@/styles/wizard.css";

function nowMs(): number {
  return Date.now();
}

export default async function PricesPage({ params }: PageProps<"/[locale]/admin/prezzi">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  // Solo l'admin: i prezzi non sono un compito dei collaboratori.
  if (!user || user.role !== "admin") notFound();
  const t = await getTranslations("priceAdmin");
  const ta = await getTranslations("admin");
  const supabase = await createClient();
  const { data } = await supabase.from("product_prices").select("*").order("sort_order");
  const loc = await getLocale();
  const now = nowMs();
  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main">
        <nav className="row" aria-label={ta("eyebrow")}>
          <Link href="/admin" className="link-serif">{ta("nav.overview")}</Link>
          <Link href="/admin/codici" className="link-serif">{ta("nav.codes")}</Link>
          <span aria-current="page" className="tag">{ta("nav.prices")}</span>
        </nav>
        <p className="caps">{t("eyebrow")}</p>
        <h1 className="title">{t("title")}</h1>
        <p className="text">{t("intro")}</p>
        <div className="price-admin">
          {(data ?? []).map((r) => <PriceForm key={r.id} row={r as PriceRow} locale={loc} nowMs={now} />)}
        </div>
      </main>
    </>
  );
}
