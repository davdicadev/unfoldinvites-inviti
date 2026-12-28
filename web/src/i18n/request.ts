import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { browserLocale, isLocale, LOCALE_COOKIE, LOCALE_HEADER } from "./config";

// Niente /en/ negli indirizzi (docs/DECISIONI.md): la lingua arriva da ?lang= (via proxy), dal
// cookie della scelta fatta, altrimenti dalla lingua del browser (italiano o, per le altre, inglese).
export default getRequestConfig(async () => {
  const h = await headers();
  const fromQuery = h.get(LOCALE_HEADER);
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(fromQuery) ? fromQuery : isLocale(fromCookie) ? fromCookie : browserLocale(h.get("accept-language"));

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
