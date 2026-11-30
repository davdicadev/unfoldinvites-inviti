import { getTranslations, setRequestLocale } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { PriceTag } from "@/components/PriceTag";
import { getPrices } from "@/lib/prices";
import { createClient } from "@/lib/supabase/server";
import "@/styles/wizard.css";

export default async function Catalog({ params }: PageProps<"/[locale]/catalogo">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("catalog");
  const supabase = await createClient();
  // Solo i template visibili (decide l'admin) e presenti nel codice.
  const { data } = await supabase.from("templates").select("id, name, product").eq("is_visible", true).order("sort_order");
  const items = (data ?? []).filter((r) => getTemplate(r.id));
  // "da …": il prezzo più basso tra Essential e Complete, con lo sconto se c'è.
  const prices = await getPrices();
  const options = [prices["invitation:essential"], prices["invitation:complete"]].filter(Boolean);
  const cheapest = options.sort((a, b) => a.cents - b.cents)[0];
  return (
    <>
      <SiteHeader signedIn={!!(await getCurrentUser())} />
      <main id="main" className="main">
        <div className="hero">
          <p className="caps">{t("eyebrow")}</p>
          <h1 className="title-xl">{t("title")}</h1>
          <p className="lead">{t("intro")}</p>
        </div>
        <ul className="catalog">
          {items.map((r) => (
            <li key={r.id} className="card catalog__card">
              <Link href={`/catalogo/${r.id}`} className="catalog__link">
                <div className="catalog__thumb">
                  <iframe title={r.name} src={`/frame/demo/${r.id}`} loading="lazy" tabIndex={-1} aria-hidden="true" />
                </div>
                <div className="catalog__meta">
                  <h2 className="serif catalog__name">{r.name}</h2>
                  {cheapest ? <PriceTag price={cheapest} size="sm" from /> : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
