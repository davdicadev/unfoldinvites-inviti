/** Prezzi di listino (CLAUDE.md). Nell'MVP sono solo mostrati: si pubblica con un codice regalo. */
export const PRICES_EUR = {
  invitation: { essential: 59, complete: 119 },
  save_the_date: 39,
  save_the_date_popup: 59,
} as const;

export function formatEur(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
}
