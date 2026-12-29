import { getTranslations } from "next-intl/server";
import { BottomNav } from "@/components/ui";

/** Navigazione dell'area sposi: Home, Ospiti, Inviti, Aiuto (D4-Dashboard). "Ospiti" apre l'invito indicato. */
export async function AreaNav({ guestsOf }: { guestsOf: string | null }) {
  const t = await getTranslations("home.nav");
  return (
    <BottomNav
      label={t("label")}
      items={[
        { href: "/app", label: t("home"), icon: "home" },
        ...(guestsOf ? [{ href: `/app/inviti/${guestsOf}/ospiti`, label: t("guests"), icon: "guests" } as const] : []),
        { href: "/app/inviti", label: t("invitations"), icon: "envelope" },
        { href: "/app/aiuto", label: t("help"), icon: "help" },
      ]}
    />
  );
}
