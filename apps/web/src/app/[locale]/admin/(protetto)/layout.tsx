import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser, isStaff } from "@/lib/auth/session";
import "@/styles/wizard.css";
import "@/styles/admin.css";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Ogni pagina del backoffice passa di qui: utente collegato, ruolo di staff, verifica in due passaggi. */
export default async function AdminLayout({ children, params }: LayoutProps<"/[locale]/admin">) {
  const { locale } = await params;
  const user = await getCurrentUser();
  if (!user) redirect({ href: { pathname: "/accedi", query: { next: "/admin" } }, locale });
  if (!isStaff(user!.role)) notFound();
  if (user!.aal !== "aal2") redirect({ href: "/admin/verifica", locale });
  return <AdminShell user={user!}>{children}</AdminShell>;
}
