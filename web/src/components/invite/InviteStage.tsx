"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { useIsDesktop } from "@/lib/client/use-desktop";
import { PhoneFrame } from "./PhoneFrame";
import styles from "./InviteStage.module.css";

/**
 * Solo su computer: l'invito degli sposi accanto a quello che stanno facendo, chiuso e da aprire.
 * Da telefono non si disegna e non si carica.
 */
export function InviteStage({ id, bare = false }: { id: string; /** Senza pannello: sta già su fondo verde. */ bare?: boolean }) {
  const t = useTranslations("preview");
  const desktop = useIsDesktop();
  return (
    <aside className={cn(styles.stage, bare && styles.bare)} aria-label={t("stage")}>
      {desktop && <PhoneFrame className={styles.phone} src={`/frame/invito/${id}`} title={t("frameTitle")} />}
    </aside>
  );
}
