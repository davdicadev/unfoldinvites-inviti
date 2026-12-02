import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/Icon";
import { signOut } from "@/lib/auth/actions";
import type { CurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { AdminNav, type NavItem } from "./AdminNav";

/** Cornice del backoffice: barra laterale scura (in alto su telefono), voci in base al ruolo. */
export async function AdminShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  const t = await getTranslations("admin");
  const tc = await getTranslations("common");
  const supabase = await createClient();
  const count = { count: "exact", head: true } as const;
  const [apps, reviews] = await Promise.all([
    supabase.from("applications").select("id", count).eq("status", "new"),
    supabase.from("reviews").select("id", count).eq("status", "pending"),
  ]);
  const items: NavItem[] = [
    { href: "/admin", label: t("nav.overview"), icon: "chart" },
    { href: "/admin/codici", label: t("nav.codes"), icon: "ticket" },
    { href: "/admin/candidature", label: t("nav.applications"), icon: "inbox", badge: apps.count ?? 0 },
    { href: "/admin/inviti", label: t("nav.invitations"), icon: "mail" },
    { href: "/admin/catalogo", label: t("nav.catalog"), icon: "layers" },
    { href: "/admin/recensioni", label: t("nav.reviews"), icon: "star", badge: reviews.count ?? 0 },
    ...(user.role === "admin" ? [{ href: "/admin/prezzi", label: t("nav.prices"), icon: "tag" as const }] : []),
  ];
  return (
    <div className="admin">
      <aside className="admin__side">
        <div className="admin__brand">
          <Logo label={tc("home")} />
          <span className="admin__brand-sub">{t("eyebrow")}</span>
        </div>
        <AdminNav items={items} label={t("eyebrow")} />
        <div className="admin__user">
          <Icon name="shield" size={16} />
          <span>
            <b>{user.email}</b>
            <span className="admin__user-role">{t(`roles.${user.role}`)} · {t("verified")}</span>
          </span>
          <form action={signOut}><button type="submit" className="admin__signout">{tc("signOut")}</button></form>
        </div>
      </aside>
      <main id="main" className="admin__main">{children}</main>
    </div>
  );
}
