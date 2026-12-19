// Prezzi degli inviti (CLAUDE.md §1, indicativi). Un solo punto da cambiare.
// Mostrati agli sposi dentro l'app (schermata della versione Complete); non sulla landing.
export const CURRENCY = "EUR";

export const PRICES = {
  invitation: { essential: 59, complete: 119 },
  save_the_date: 39,
  save_the_date_popup: 59,
} as const;

/** "59 €" in italiano, "€59" in inglese. */
export function formatPrice(amount: number, locale: string): string {
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : "it-IT", {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(amount);
}
