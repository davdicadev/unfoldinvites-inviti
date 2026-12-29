/** "29 maggio 2027" da AAAA-MM-GG o da un istante. */
export function dateLabel(date: string, locale: string, year = true): string {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(date);
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", ...(year && { year: "numeric" }), timeZone: day ? "UTC" : "Europe/Rome" }).format(new Date(date));
}

const romeDay = (d: Date) => Date.parse(new Intl.DateTimeFormat("sv", { timeZone: "Europe/Rome" }).format(d)) / 864e5;

/** "oggi", "ieri", "5 giorni fa"; oltre una settimana la data. */
export function whenLabel(iso: string, locale: string, now = new Date()): string {
  const days = romeDay(new Date(iso)) - romeDay(now);
  return days > -7 ? new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(Math.min(0, days), "day") : dateLabel(iso, locale, false);
}

/** Giorni da oggi a una data (AAAA-MM-GG); negativi se è passata. */
export const daysTo = (date: string, today: string) => Math.round((Date.parse(date) - Date.parse(today)) / 864e5);
