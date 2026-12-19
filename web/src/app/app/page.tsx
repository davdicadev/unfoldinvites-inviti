import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Button, ButtonLink, Card, Icon, Logo } from "@/components/ui";
import { signOut } from "@/lib/auth/actions";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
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
  const supabase = await createClient();
  const { data: drafts } = await supabase
    .from("invitations")
    .select("id, content")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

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
        {drafts && drafts.length > 0 && (
          <Card>
            <h2 className="eyebrow">{t("drafts")}</h2>
            <ul className={styles.drafts}>
              {drafts.map((d) => {
                const c = d.content as { couple?: { partner1?: string; partner2?: string } };
                return (
                  <li key={d.id}>
                    <Link className={styles.draftLink} href={`/app/inviti/${d.id}/modifica/giorni`}>
                      {c.couple?.partner1} &amp; {c.couple?.partner2}
                      <Icon name="arrowRight" size={16} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
        <ButtonLink href="/app/inizia" block>
          {t("create")}
        </ButtonLink>
        <form action={signOut}>
          <Button type="submit" variant="secondary" block>
            {t("signOut")}
          </Button>
        </form>
      </main>
    </div>
  );
}
