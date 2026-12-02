import type { Metadata } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { textDirection } from "@/i18n/locales";
import { cookies } from "next/headers";
import { CookieBanner } from "@/components/CookieBanner";
import { CONSENT_COOKIE, parseConsent } from "@/lib/consent";
import { SiteFooter } from "@/components/SiteFooter";
import "@/styles/globals.css";

const inter = localFont({
  src: "../../fonts/inter.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});
const cormorant = localFont({
  src: [
    { path: "../../fonts/cormorant-garamond.woff2", style: "normal", weight: "300 700" },
    { path: "../../fonts/cormorant-garamond-italic.woff2", style: "italic", weight: "300 700" },
  ],
  variable: "--font-cormorant",
  display: "swap",
});

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("title"), description: t("description") };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "common" });
  const consent = parseConsent((await cookies()).get(CONSENT_COOKIE)?.value);

  return (
    <html lang={locale} dir={textDirection(locale)} className={`${inter.variable} ${cormorant.variable}`}>
      <body>
        <a className="skip-link" href="#main">{t("skipToContent")}</a>
        <NextIntlClientProvider>
          {children}
          <SiteFooter />
          <CookieBanner initialOpen={!consent} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
