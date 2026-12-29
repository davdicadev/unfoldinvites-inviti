import type { ReactNode } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BottomNav, Logo } from "@/components/ui";
import { cn } from "@/lib/cn";
import { proSignOut } from "@/lib/pro/sign-out";
import { studioSession } from "@/lib/pro/server";
import { initials } from "@/lib/pro/rules";
import { AddButton, SideNav } from "./SideNav";
import { Meter } from "./Meter";
import styles from "./ProFrame.module.css";

/**
 * Cornice di Unfold Pro: da computer il menu verde a sinistra (WP-Studio), da telefono la barra in
 * basso con il pulsante + (WP-Mobile). `task`: pagina di un matrimonio, da telefono si torna con la freccia.
 */
export async function ProFrame({ task, children }: { task?: boolean; children: ReactNode }) {
  const s = await studioSession();
  if (!s) return children;
  const t = await getTranslations("pro");
  const { studio } = s;
  const partner = studio.status !== "pending";
  let granted = 0;
  if (partner) {
    const { data } = await s.supabase.from("studio_credits").select("delta").eq("studio_id", studio.id).gt("delta", 0);
    granted = (data ?? []).reduce((n, c) => n + c.delta, 0);
  }
  const items = [
    { href: "/pro", label: t(partner ? "nav.myWeddings" : "nav.today") },
    ...(partner ? [{ href: "/pro/calendario", label: t("nav.calendar") }] : []),
    { href: "/pro/marchio", label: t("nav.brand") },
    { href: "/pro/collaboratori", label: t("nav.team") },
    ...(partner ? [{ href: "/pro/codice", label: t("nav.code") }] : []),
  ];
  return (
    <div className={styles.shell}>
      <nav className={styles.side} aria-label={t("nav.label")}>
        <Link href="/pro" className={styles.brand}>
          <Logo onDark pro />
        </Link>
        <Link href="/pro/studio" className={styles.studio}>
          <span className={styles.avatar} aria-hidden="true">
            {initials(studio.name)}
          </span>
          <span>
            <strong>{studio.name}</strong>
            <small>{t(`shell.${studio.status}`)}</small>
          </span>
        </Link>
        <SideNav items={items} />
        {partner && (
          <Link href="/pro/codice" className={styles.credits}>
            {t("shell.credits")}
            <span>
              <strong>{studio.partner_credits}</strong> {t("shell.creditsOf", { n: Math.max(granted, studio.partner_credits) })}
            </span>
            <Meter className={styles.meter} value={studio.partner_credits} max={Math.max(granted, studio.partner_credits)} />
          </Link>
        )}
        <form action={proSignOut} className={cn(styles.exit, !partner && styles.exitAlone)}>
          <button type="submit">{t("nav.signOut")}</button>
        </form>
      </nav>
      <div className={cn(styles.content, !task && styles.withBar)}>
        {studio.status === "suspended" && (
          <p role="status" className={styles.suspended}>
            {t("shell.suspendedNote")}
          </p>
        )}
        {children}
      </div>
      {!task && (
        <div className={styles.phone}>
          {partner && s.editor && (
            <AddButton label={t("home.new")} />
          )}
          <BottomNav
            label={t("nav.label")}
            items={[
              { href: "/pro", label: t("nav.today"), icon: "home" },
              ...(partner ? ([{ href: "/pro/matrimoni", label: t("nav.weddings"), icon: "envelope" }, { href: "/pro/calendario", label: t("nav.calendar"), icon: "calendar" }] as const) : []),
              { href: "/pro/studio", label: t("nav.studio"), icon: "person", also: ["/pro/marchio", "/pro/collaboratori", "/pro/codice"] },
            ]}
          />
        </div>
      )}
    </div>
  );
}
