import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui";
import { ownInvitation } from "@/lib/guests/server";
import { canChangeEnvelope, envelopeUntil } from "@/lib/invitations/envelope";
import { getCurrentUser } from "@/lib/supabase/server";
import { envelopeCatalog } from "@/lib/templates/catalog";
import styles from "../privacy/page.module.css";
import { EnvelopeForm } from "./EnvelopeForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("envelope");
  return { title: t("title") };
}

/** "Cambia busta" (D4-Dashboard): libero in bozza, gratis per 7 giorni dalla pubblicazione. */
export default async function EnvelopePage({ params }: PageProps<"/app/inviti/[id]/busta">) {
  const { id } = await params;
  if (!(await getCurrentUser())) redirect(`/app/accesso?next=/app/inviti/${id}/busta`);
  const inv = await ownInvitation(id);
  if (!inv) notFound();
  const t = await getTranslations("envelope");
  const until = envelopeUntil(inv.published_at);
  const date = until && new Intl.DateTimeFormat(await getLocale(), { day: "numeric", month: "long", timeZone: "Europe/Rome" }).format(until);
  return (
    <main className={styles.page}>
      <Link href="/app" className={styles.back} aria-label={t("back")}>
        <Icon name="arrowLeft" size={18} />
      </Link>
      <h1 className={`title ${styles.title}`}>{t("title")}</h1>
      {canChangeEnvelope(inv.published_at) ? (
        <>
          <p className={styles.text}>{t("intro")}</p>
          {date && <p className={styles.text}>{t("until", { date })}</p>}
          <EnvelopeForm id={id} current={inv.template_id} catalog={await envelopeCatalog(inv.supabase)} online={!!inv.published_slug} />
        </>
      ) : (
        <p className={styles.text}>{t("errors.closed")}</p>
      )}
    </main>
  );
}
