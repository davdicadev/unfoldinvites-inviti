import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CookieSettingsButton } from "./CookieBanner";

/** Piè di pagina del sito: link legali e scelte sui cookie. */
export async function SiteFooter() {
  const t = await getTranslations("footer");
  return (
    <footer className="site-footer">
      <nav aria-label={t("label")}>
        <Link href="/privacy">{t("privacy")}</Link>
        <Link href="/cookie">{t("cookie")}</Link>
        <CookieSettingsButton className="site-footer__btn" />
        <Link href="/candidatura">{t("apply")}</Link>
      </nav>
      <p>© 2026 Unfold</p>
    </footer>
  );
}
