import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, parseSiteLocales } from "./locales";

export const routing = defineRouting({
  locales: parseSiteLocales(process.env.NEXT_PUBLIC_SITE_LOCALES),
  defaultLocale: DEFAULT_LOCALE,
  // L'italiano resta senza prefisso (/accedi); le altre lingue lo hanno (/en/accedi).
  // I codici lingua sono tra gli slug riservati, così non si scontrano con gli inviti.
  localePrefix: "as-needed",
});
