import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui";
import { ownInvitation } from "@/lib/guests/server";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import styles from "../privacy/page.module.css";
import { ReviewForm } from "./ReviewForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("review");
  return { title: t("title") };
}

/** "Lascia un parere" (D4-Dashboard). Foto e video arrivano dopo. */
export default async function ReviewPage({ params }: PageProps<"/app/inviti/[id]/parere">) {
  const { id } = await params;
  if (!(await getCurrentUser())) redirect(`/app/accesso?next=/app/inviti/${id}/parere`);
  const inv = await ownInvitation(id);
  if (!inv) notFound();
  if (!inv.published_slug) redirect("/app");
  const supabase = await createClient();
  const { data } = await supabase.from("reviews").select("id").eq("invitation_id", id).eq("kind", "text").limit(1);
  const t = await getTranslations("review");
  return (
    <main className={styles.page}>
      <Link href="/app" className={styles.back} aria-label={t("back")}>
        <Icon name="arrowLeft" size={18} />
      </Link>
      <h1 className={`title ${styles.title}`}>{t("title")}</h1>
      <p className={styles.text}>{t("intro")}</p>
      <ReviewForm id={id} sent={!!data?.length} />
    </main>
  );
}
