import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PageHead } from "@/components/pro/PageHead";
import styles from "@/components/pro/Pro.module.css";
import { StudioForm } from "@/components/pro/StudioForm";
import { Button, Icon } from "@/components/ui";
import { saveStudio } from "@/lib/pro/actions";
import { proSignOut } from "@/lib/pro/sign-out";
import { requireStudio } from "@/lib/pro/server";

const EMAIL = "ciao@unfoldinvites.com";

export async function generateMetadata() {
  return { title: (await getTranslations("pro"))("studio.title") };
}

/** Profilo dello studio; da telefono anche il menu con marchio, collaboratori e codice. */
export default async function StudioPage() {
  const { studio, user, name, owner } = await requireStudio();
  const t = await getTranslations("pro");
  return (
    <main className={styles.page}>
      <PageHead title={t("studio.title")} />
      <div className={styles.columns}>
        <section className={styles.card}>
          <StudioForm fields={owner} initial={{ name: studio.name, email: studio.contact_email, zone: studio.zone ?? "", weddings: studio.weddings_per_year ?? "", person: name ?? "" }} action={saveStudio} submit={t("studio.save")} />
        </section>
        <div className={styles.stack}>
          <nav aria-label={t("studio.menu")} className={styles.menu}>
            <Link href="/pro/marchio">
              {t("nav.brand")} <Icon name="arrowRight" size={16} />
            </Link>
            <Link href="/pro/collaboratori">
              {t("nav.team")} <Icon name="arrowRight" size={16} />
            </Link>
            {studio.status !== "pending" && (
              <Link href="/pro/codice">
                {t("nav.code")} <Icon name="arrowRight" size={16} />
              </Link>
            )}
          </nav>
          <p className={styles.note}>
            {t("studio.help")} <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </p>
          <p className={styles.note}>{t("studio.signedInAs", { email: user.email ?? "" })}</p>
          <form action={proSignOut}>
            <Button type="submit" variant="secondary" block>
              {t("nav.signOut")}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
