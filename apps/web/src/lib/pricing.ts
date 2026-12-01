/**
 * Prezzi dei prodotti: li decide l'admin nel backoffice (tabella product_prices).
 * Nell'MVP sono solo mostrati: si pubblica con un codice regalo.
 */

export type PriceRow = {
  id: string;
  product: "invitation" | "save_the_date" | "save_the_date_popup" | "proposal";
  tier: "essential" | "complete" | null;
  list_price_cents: number;
  sale_price_cents: number | null;
  sale_label: string | null;
  sale_starts_at: string | null;
  sale_ends_at: string | null;
  /** Solo Save the Date: prezzo per chi ha un invito Complete pubblicato. */
  complete_price_cents?: number | null;
};

export type Price = {
  /** Prezzo da pagare adesso (scontato se c'è uno sconto attivo). */
  cents: number;
  /** Prezzo di listino, se diverso: da mostrare barrato. */
  listCents: number | null;
  label: string | null;
  endsAt: string | null;
  /** Percentuale di sconto, arrotondata. */
  percentOff: number | null;
};

/** Lo sconto vale se c'è un prezzo scontato e oggi è dentro le date (se indicate). */
export function effectivePrice(row: PriceRow, now: number = Date.now()): Price {
  const sale = row.sale_price_cents;
  const started = !row.sale_starts_at || Date.parse(row.sale_starts_at) <= now;
  const notEnded = !row.sale_ends_at || Date.parse(row.sale_ends_at) > now;
  if (sale != null && sale < row.list_price_cents && started && notEnded) {
    return {
      cents: sale,
      listCents: row.list_price_cents,
      label: row.sale_label,
      endsAt: row.sale_ends_at,
      percentOff: Math.round((1 - sale / row.list_price_cents) * 100),
    };
  }
  return { cents: row.list_price_cents, listCents: null, label: null, endsAt: null, percentOff: null };
}

/**
 * Prezzo del Save the Date per chi ha un invito Complete pubblicato.
 * Vale se è più basso del prezzo in vigore (uno sconto più forte resta lo sconto).
 */
export function completePrice(row: PriceRow, current: Price): Price | null {
  const c = row.complete_price_cents;
  if (c == null || c >= current.cents) return null;
  return {
    cents: c,
    listCents: row.list_price_cents,
    label: null,
    endsAt: null,
    percentOff: Math.round((1 - c / row.list_price_cents) * 100),
  };
}

export function formatEur(cents: number, locale: string): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}

export function priceKey(product: PriceRow["product"], tier?: PriceRow["tier"]): string {
  return product === "invitation" ? `invitation:${tier ?? "essential"}` : product;
}
