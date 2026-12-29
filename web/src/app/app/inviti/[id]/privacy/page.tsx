import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ownInvitation } from "@/lib/guests/server";
import { invitationPin } from "@/lib/invitations/pin";
import { getCurrentUser } from "@/lib/supabase/server";
import { PinCard } from "./PinCard";
import { TaskPage } from "../TaskPage";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("privacy");
  return { title: t("title") };
}

/** "PIN e privacy" (D4-Dashboard): PIN facoltativo per aprire l'invito. */
export default async function PrivacyPage({ params }: PageProps<"/app/inviti/[id]/privacy">) {
  const { id } = await params;
  if (!(await getCurrentUser())) redirect(`/app/accesso?next=/app/inviti/${id}/privacy`);
  const inv = await ownInvitation(id, true);
  if (!inv) notFound();
  const t = await getTranslations("privacy");
  return (
    <TaskPage invitation={{ id, tier: inv.tier, role: inv.role }} title={t("title")} back={t("back")}>
      <PinCard id={id} initial={await invitationPin(id, inv.pin_version)} />
      <section className={styles.card}>
        <h2 className={styles.cardTitle}>{t("alwaysTitle")}</h2>
        <ul className={styles.points}>
          <li>{t("always1")}</li>
          <li>{t("always2")}</li>
          <li>{t("always3")}</li>
        </ul>
      </section>
    </TaskPage>
  );
}
