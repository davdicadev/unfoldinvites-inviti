import { getTranslations, setRequestLocale } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { DemoFrame } from "@/components/DemoFrame";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { PriceTag } from "@/components/PriceTag";
import { getPrices } from "@/lib/prices";
import { completePrice, formatEur } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import "@/styles/wizard.css";

export default async function Catalog({ params }: PageProps<"/[locale]/catalogo">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("catalog");
  const tp = await getTranslations("prices");
  const supabase = await createClient();
  // Solo i template visibili (decide l'admin) e presenti nel codice.
  const { data } = await supabase.from("templates").select("id, name, product").eq("is_visible", true).order("sort_order");
  const items = (data ?? []).filter((r) => getTemplate(r.id));
  const prices = await getPrices();
  // Invito: "da …", il prezzo più basso tra Essential e Complete, con lo sconto se c'è.
  const options = [prices["invitation:essential"], prices["invitation:complete"]].filter(Boolean);
  const cheapest = options.sort((a, b) => a.cents - b.cents)[0];
  // Save the Date e Pop-Up: prezzo unico, e il prezzo con Complete se l'admin l'ha impostato.
  const single = (product: string) => {
    const p = prices[product];
    return p ? { price: p, complete: completePrice(p.row, p) } : null;
  };
  const groups = (["invitation", "save_the_date", "save_the_date_popup"] as const)
    .map((product) => ({ product, items: items.filter((r) => r.product === product) }))
    .filter((g) => g.items.length);
  return (
    <>
      <SiteHeader signedIn={!!(await getCurrentUser())} />
      <main id="main" className="main">
        <div className="hero">
          <p className="caps">{t("eyebrow")}</p>
          <h1 className="title-xl">{t("title")}</h1>
          <p className="lead">{t("intro")}</p>
        </div>
        {groups.map((g) => (
          <section key={g.product} className="catalog__group" aria-labelledby={`cat-${g.product}`}>
            <h2 id={`cat-${g.product}`} className="caps catalog__group-title">{t(`products.${g.product}`)}</h2>
            <ul className="catalog">
              {g.items.map((r) => (
                <li key={r.id} className="card catalog__card" data-testid={`template-${r.id}`}>
                  <Link href={`/catalogo/${r.id}`} className="catalog__link">
                    <div className="catalog__thumb">
                      <DemoFrame title={r.name} src={`/frame/demo/${r.id}`} hidden />
                    </div>
                    <div className="catalog__meta">
                      <h3 className="serif catalog__name">{r.name}</h3>
                      {g.product === "invitation"
                        ? (cheapest ? <PriceTag price={cheapest} size="sm" from /> : null)
                        : (single(g.product) ? <PriceTag price={single(g.product)!.price} size="sm" /> : null)}
                      {g.product !== "invitation" && single(g.product)?.complete ? (
                        <span className="small">{tp("completeNote", { price: formatEur(single(g.product)!.complete!.cents, locale) })}</span>
                      ) : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
