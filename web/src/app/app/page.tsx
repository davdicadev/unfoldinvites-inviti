import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Button, Card, Logo } from "@/components/ui";
import { signOut } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/supabase/server";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("home");
  return { title: t("metaTitle") };
}

// Provvisoria: l'area sposi (D4-Dashboard) arriva nella Fase 3.
export default async function CoupleHome() {
  const user = await getCurrentUser();
  if (!user) redirect("/app/accesso");
  const t = await getTranslations("home");

  return (
    <div className={styles.page}>
      <header className={styles.band}>
        <Logo onDark />
        <p className="eyebrow eyebrow-light">{t("eyebrow")}</p>
        <h1 className={`title ${styles.heroTitle}`}>{t("title")}</h1>
      </header>
      <main className={styles.body}>
        <Card>
          <p className="text">{t("signedInAs", { email: user.email ?? "" })}</p>
          <p className="text">{t("soon")}</p>
        </Card>
        <form action={signOut}>
          <Button type="submit" variant="secondary" block>
            {t("signOut")}
          </Button>
        </form>
      </main>
    </div>
  );
}
