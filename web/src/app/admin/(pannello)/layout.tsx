import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import styles from "@/components/admin/Panel.module.css";
import { Logo } from "@/components/ui";
import { requireAdmin } from "@/lib/admin/server";
import { adminSignOutAny } from "@/lib/admin/sign-out";

export const metadata: Metadata = { title: { default: "Backoffice", template: "%s · Backoffice" }, robots: { index: false } };

/** D4-Admin: menu verde scuro a sinistra. Solo in italiano (lo usa il titolare). */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { until } = await requireAdmin();
  const time = new Intl.DateTimeFormat("it", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" }).format(until);
  return (
    <div className={styles.shell}>
      <nav className={styles.side} aria-label="Backoffice">
        <Logo onDark admin className={styles.brand} />
        <AdminNav />
        <form action={adminSignOutAny} className={styles.session}>
          Doppia verifica attiva fino alle {time}
          <br />
          <button type="submit">Esci</button>
        </form>
      </nav>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
