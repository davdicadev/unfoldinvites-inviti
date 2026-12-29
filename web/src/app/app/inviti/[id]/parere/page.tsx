import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ownInvitation } from "@/lib/guests/server";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import styles from "../privacy/page.module.css";
import { TaskPage } from "../TaskPage";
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
    <TaskPage invitation={{ id, tier: inv.tier }} title={t("title")} back={t("back")} intro={<p className={styles.text}>{t("intro")}</p>}>
      <ReviewForm id={id} sent={!!data?.length} />
    </TaskPage>
  );
}
