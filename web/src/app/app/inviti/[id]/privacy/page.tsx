import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui";
import { ownInvitation } from "@/lib/guests/server";
import { invitationPin } from "@/lib/invitations/pin";
import { getCurrentUser } from "@/lib/supabase/server";
import { PinCard } from "./PinCard";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("privacy");
  return { title: t("title") };
}

/** "PIN e privacy" (D4-Dashboard): PIN facoltativo per aprire l'invito. */
export default async function PrivacyPage({ params }: PageProps<"/app/inviti/[id]/privacy">) {
  const { id } = await params;
  if (!(await getCurrentUser())) redirect(`/app/accesso?next=/app/inviti/${id}/privacy`);
  const inv = await ownInvitation(id);
  if (!inv) notFound();
  const t = await getTranslations("privacy");
  return (
    <main className={styles.page}>
      <Link href="/app" className={styles.back} aria-label={t("back")}>
        <Icon name="arrowLeft" size={18} />
      </Link>
      <h1 className={`title ${styles.title}`}>{t("title")}</h1>
      <PinCard id={id} initial={await invitationPin(id, inv.pin_version)} />
      <section className={styles.card}>
        <h2 className={styles.cardTitle}>{t("alwaysTitle")}</h2>
        <ul className={styles.points}>
          <li>{t("always1")}</li>
          <li>{t("always2")}</li>
          <li>{t("always3")}</li>
        </ul>
      </section>
    </main>
  );
}
