import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SecondFactor } from "@/components/admin/SecondFactor";
import styles from "@/components/admin/Access.module.css";
import { LoginForm } from "@/components/auth/LoginForm";
import { Card, Logo } from "@/components/ui";
import { adminSession } from "@/lib/admin/server";
import { adminSignOutAny } from "@/lib/admin/sign-out";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Accesso al backoffice", robots: { index: false } };

/** Backoffice: codice via email e poi app di verifica (TOTP), ogni 8 ore. */
export default async function AdminLoginPage() {
  if (await adminSession()) redirect("/admin");
  const user = await getCurrentUser();
  let admin = false;
  if (user) {
    const supabase = await createClient();
    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    admin = data?.role === "admin";
  }
  return (
    <main className={styles.page}>
      <Logo onDark admin />
      <Card variant="raised" padded={false} className={styles.card}>
        {!user ? (
          <div className={styles.form}>
            <LoginForm next="/admin/accesso" createUser={false} sitekey={process.env.OTP_TURNSTILE_SITEKEY} />
          </div>
        ) : admin ? (
          <SecondFactor />
        ) : (
          <form action={adminSignOutAny} className={styles.form}>
            <h1 className="title">Accesso riservato</h1>
            <p className="text">{user.email} non può entrare nel backoffice.</p>
            <button type="submit" className={styles.link}>
              Entrate con un&apos;altra email
            </button>
          </form>
        )}
      </Card>
    </main>
  );
}
