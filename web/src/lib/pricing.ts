// Prezzi e contenuto dei piani: l'unico punto da cambiare (confermati dal titolare il 29/12/2026).
// In euro, pagamento unico, nessuno sconto. Li usano "Si comincia", il confronto, Pubblica, il passaggio
// a Complete e, quando ci saranno, pagamento ed email. L'importo addebitato si calcola sempre da qui,
// sul server: mai da un prezzo mandato dal browser. Sul sito si mostrano solo a fine lancio.
export const CURRENCY = "EUR";

export const PRICES = {
  invitation: { essential: 59, complete: 119 },
  save_the_date: 39,
  save_the_date_popup: 39,
} as const;

/** Da Essential a Complete dopo lo sblocco: si paga la differenza (decisione del 28/12/2026). */
export const UPGRADE_PRICE = PRICES.invitation.complete - PRICES.invitation.essential;

type Included = true | false | "text" | { price: number };
/**
 * Cosa comprende ogni piano. Nomi e valori ("text") stanno nei messaggi, in "plans".
 * Un prezzo al posto di sì o no: con quel piano si compra a parte.
 */
export const PLAN_FEATURES: ReadonlyArray<{ key: string; essential: Included; complete: Included }> = [
  { key: "envelope", essential: true, complete: true },
  { key: "sections", essential: true, complete: true },
  { key: "rsvp", essential: true, complete: true },
  { key: "days", essential: "text", complete: "text" },
  { key: "languages", essential: "text", complete: "text" },
  { key: "music", essential: "text", complete: "text" },
  { key: "rsvpFull", essential: false, complete: true },
  { key: "guestList", essential: false, complete: true },
  { key: "gallery", essential: false, complete: true },
  { key: "travel", essential: false, complete: true },
  { key: "scratch", essential: false, complete: true },
  { key: "saveTheDate", essential: { price: PRICES.save_the_date }, complete: true },
  { key: "popup", essential: { price: PRICES.save_the_date_popup }, complete: true },
];

/** Quello che si aggiunge passando da Essential a Complete. */
export const COMPLETE_ONLY = PLAN_FEATURES.filter((f) => f.essential !== true);

/** "59 €" in italiano, "€59" in inglese. */
export function formatPrice(amount: number, locale: string): string {
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : "it-IT", {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(amount);
}
