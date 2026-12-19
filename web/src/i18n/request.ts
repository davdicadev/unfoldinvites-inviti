import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLocale, LOCALE_COOKIE, LOCALE_HEADER } from "./config";

// Niente /en/ negli indirizzi (docs/DECISIONI.md): la lingua arriva da ?lang= (via proxy) o dal cookie.
export default getRequestConfig(async () => {
  const fromQuery = (await headers()).get(LOCALE_HEADER);
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(fromQuery) ? fromQuery : isLocale(fromCookie) ? fromCookie : defaultLocale;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
