export const DRAFT: Record<string, string> = { none: "Non iniziata", started: "In corso", ready: "Pronta", online: "Online" };
export const SOURCE: Record<string, string> = { waitlist: "Lista d'attesa", referral: "Referral", partner: "Partner", app: "Dall'app", altro: "Altro" };
export const TIER = { essential: "Essential", complete: "Complete" };

const ROME = "Europe/Rome";
export const day = (iso: string | null) => (iso ? new Intl.DateTimeFormat("it", { day: "numeric", month: "short", year: "numeric", timeZone: ROME }).format(new Date(iso)) : "–");
export const shortDay = (date: string) => new Intl.DateTimeFormat("it", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
export function wedding(month: number | null, year: number | null) {
  if (!month) return year ? String(year) : "Non indicato";
  return `${new Intl.DateTimeFormat("it", { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2027, month - 1, 15)))} ${year ?? ""}`.trim();
}
/** Primo valore di un parametro dell'indirizzo. */
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
