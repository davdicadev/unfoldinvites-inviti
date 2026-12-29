import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { BottomNav } from "@/components/ui";
import styles from "./AreaFrame.module.css";

type Props = {
  /** Invito aperto da "Ospiti" (solo Complete); null: la voce non c'è. */
  guestsOf: string | null;
  /** Pagina di un compito (PIN, cambio busta, …): da telefono si torna con la freccia, senza barra. */
  task?: boolean;
  children: ReactNode;
};

/**
 * Cornice dell'area sposi: Home, Ospiti, Inviti, Aiuto (D4-Dashboard).
 * Da telefono la barra sta in basso; da computer in alto, alta come quella dell'editor.
 */
export async function AreaFrame({ guestsOf, task, children }: Props) {
  const t = await getTranslations("home.nav");
  return (
    <div className={styles.frame}>
      <BottomNav
        wide
        phoneHidden={task}
        label={t("label")}
        items={[
          { href: "/app", label: t("home"), icon: "home" },
          ...(guestsOf ? [{ href: `/app/inviti/${guestsOf}/ospiti`, label: t("guests"), icon: "guests" } as const] : []),
          { href: "/app/inviti", label: t("invitations"), icon: "envelope" },
          { href: "/app/aiuto", label: t("help"), icon: "help" },
        ]}
      />
      {children}
    </div>
  );
}
