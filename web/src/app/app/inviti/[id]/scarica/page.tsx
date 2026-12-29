import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ButtonLink, Icon } from "@/components/ui";
import { ownInvitation } from "@/lib/guests/server";
import { getCurrentUser } from "@/lib/supabase/server";
import styles from "../privacy/page.module.css";
import { DownloadZip } from "./DownloadZip";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("offline");
  return { title: t("title") };
}

/** Versione offline: uno ZIP da tenere per sempre. Il video arriva dopo l'MVP. */
export default async function OfflinePage({ params }: PageProps<"/app/inviti/[id]/scarica">) {
  const { id } = await params;
  if (!(await getCurrentUser())) redirect(`/app/accesso?next=/app/inviti/${id}/scarica`);
  const inv = await ownInvitation(id);
  if (!inv) notFound();
  const t = await getTranslations("offline");
  return (
    <main className={styles.page}>
      <Link href="/app" className={styles.back} aria-label={t("back")}>
        <Icon name="arrowLeft" size={18} />
      </Link>
      <h1 className={`title ${styles.title}`}>{t("title")}</h1>
      <p className={styles.text}>{t("intro")}</p>
      <ul className={styles.points}>
        <li>{t("point1")}</li>
        <li>{t("point2")}</li>
        <li>{t("point3")}</li>
      </ul>
      {inv.unlocked_at ? (
        <DownloadZip id={id} />
      ) : (
        <>
          <p className={styles.text}>{t("locked")}</p>
          <ButtonLink href={`/app/inviti/${id}/pubblica`} block>
            {t("lockedCta")}
          </ButtonLink>
        </>
      )}
    </main>
  );
}
