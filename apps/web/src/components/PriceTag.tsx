import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { formatEur, type Price } from "@/lib/pricing";

/** Prezzo per il sito: con uno sconto attivo, il listino barrato, l'etichetta e la scadenza. */
export async function PriceTag({ price, size = "md", from = false }: { price: Price; size?: "sm" | "md" | "lg"; from?: boolean }) {
  const locale = await getLocale();
  const t = await getTranslations("prices");
  const format = await getFormatter();
  const now = formatEur(price.cents, locale);
  return (
    <span className={`price price--${size}${price.listCents ? " price--sale" : ""}`}>
      {price.label ? <span className="price__label">{price.label}</span> : null}
      <span className="price__row">
        {from ? <span className="price__from">{t("from")}</span> : null}
        {price.listCents ? (
          <>
            <s className="price__list"><span className="visually-hidden">{t("was")} </span>{formatEur(price.listCents, locale)}</s>
            <span className="price__now"><span className="visually-hidden">{t("now")} </span>{now}</span>
            {price.percentOff ? <span className="price__off">−{price.percentOff}%</span> : null}
          </>
        ) : <span className="price__now">{now}</span>}
      </span>
      {price.listCents && price.endsAt ? (
        <span className="price__ends">{t("until", { date: format.dateTime(new Date(Date.parse(price.endsAt) - 60_000), { day: "numeric", month: "long" }) })}</span>
      ) : null}
    </span>
  );
}
