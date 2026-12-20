import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui";
import { loadInvitation } from "@/lib/editor/server";
import { getCurrentUser } from "@/lib/supabase/server";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("publish");
  return { title: t("metaTitle") };
}

// Provvisoria: il passo Pubblica (D4-Pubblica, acquisto e pubblicazione) arriva nelle Fasi 2 e 3.
export default async function PublishPage({ params }: PageProps<"/app/inviti/[id]/pubblica">) {
  const { id } = await params;
  if (!(await getCurrentUser())) redirect(`/app/accesso?next=/app/inviti/${id}/pubblica`);
  const inv = await loadInvitation(id);
  if (!inv) notFound();
  const t = await getTranslations("publish");
  return (
    <div className={styles.page}>
      <main className={styles.card}>
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="title">{t("title")}</h1>
        <p className="text">{t("soon")}</p>
        <Link href={`/app/inviti/${inv.id}/anteprima`} className={styles.back}>
          <Icon name="arrowLeft" size={16} /> {t("back")}
        </Link>
      </main>
    </div>
  );
}
