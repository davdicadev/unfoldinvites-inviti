import type { Locale } from "@/i18n/config";

/** Indirizzo della landing (stesso dominio in produzione). */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://unfoldinvites.com";

/** Pagine legali della landing, per lingua. */
export function legalUrls(locale: Locale) {
  return locale === "en"
    ? { terms: `${SITE_URL}/en/terms/`, privacy: `${SITE_URL}/en/privacy/` }
    : { terms: `${SITE_URL}/termini/`, privacy: `${SITE_URL}/privacy/` };
}
