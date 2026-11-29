import { getTranslations } from "next-intl/server";
import { signOut } from "@/lib/auth/actions";
import { Logo } from "./Logo";

export async function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const t = await getTranslations("common");
  return (
    <header className="site-header">
      <Logo label={t("home")} />
      {signedIn ? (
        <form action={signOut}>
          <button type="submit" className="link-serif">{t("signOut")}</button>
        </form>
      ) : null}
    </header>
  );
}
