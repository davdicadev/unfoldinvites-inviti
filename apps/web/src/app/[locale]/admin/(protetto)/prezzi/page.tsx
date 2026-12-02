import { notFound } from "next/navigation";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { PriceForm } from "./PriceForm";
import { getCurrentUser } from "@/lib/auth/session";
import type { PriceRow } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";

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
  const supabase = await createClient();
  const { data } = await supabase.from("product_prices").select("*").order("sort_order");
  const loc = await getLocale();
  const now = nowMs();
  return (
    <>
      <div className="admin-head">
        <div><p className="caps">{t("eyebrow")}</p><h1 className="title">{t("title")}</h1></div>
      </div>
      <p className="text">{t("intro")}</p>
      <div className="price-admin">
        {(data ?? []).map((r) => <PriceForm key={r.id} row={r as PriceRow} locale={loc} nowMs={now} />)}
      </div>
    </>
  );
}
