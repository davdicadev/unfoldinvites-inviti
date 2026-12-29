import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BrandForm } from "@/components/pro/BrandForm";
import styles from "@/components/pro/Pro.module.css";
import { StudioForm } from "@/components/pro/StudioForm";
import { Card, Logo, ToastProvider } from "@/components/ui";
import { logoUrl } from "@/lib/invitations/context";
import { createStudio } from "@/lib/pro/actions";
import { proUser, studioSession } from "@/lib/pro/server";

export const metadata: Metadata = { title: "Unfold Pro" };

/** WP-Benvenuto: i dati dello studio e poi la firma. La richiesta parte già dopo il primo passo. */
export default async function WelcomePage({ searchParams }: PageProps<"/pro/benvenuto">) {
  const s = await proUser();
  if (!s) redirect("/pro/accesso?next=/pro/benvenuto");
  const session = await studioSession();
  const second = (await searchParams).passo === "firma";
  if (session && (!second || !session.owner)) redirect("/pro");
  if (!session && second) redirect("/pro/benvenuto");
  const t = await getTranslations("pro");
  return (
    <ToastProvider>
      <div className={styles.welcome}>
        <header className={styles.welcomeBand}>
          <Logo onDark pro />
          <h1 className="title">
            {t("login.titleStart")} <em>{t("login.titleEmphasis")}</em>
          </h1>
        </header>
        <main>
          <Card variant="raised">
            <div className={styles.form}>
              <p className={styles.note}>{t("welcome.step", { n: second ? 2 : 1 })}</p>
              <h2 className={styles.cardTitle}>{t(second ? "welcome.brandTitle" : "welcome.title")}</h2>
              {second && <p className={styles.note}>{t("welcome.brandIntro")}</p>}
              {session ? (
                <BrandForm studio={session.studio.name} logo={session.studio.logo_path && logoUrl(session.studio.logo_path)} signature={session.studio.signature ?? ""} website={session.studio.website ?? ""} submit={t("welcome.finish")} next="/pro" />
              ) : (
                <StudioForm initial={{ name: "", email: s.user.email ?? "", zone: "", weddings: "1-10", person: s.name ?? "" }} action={createStudio} submit={t("welcome.continue")} next="/pro/benvenuto?passo=firma" />
              )}
            </div>
          </Card>
        </main>
      </div>
    </ToastProvider>
  );
}
