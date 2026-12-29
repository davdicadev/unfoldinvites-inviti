import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DeleteForm } from "@/components/account/DeleteForm";
import { UUID } from "@/lib/editor/steps";
import { deleteInvitation } from "@/lib/invitations/delete-actions";
import { coupleNames } from "@/lib/invitations/notice";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { TaskPage } from "../TaskPage";
import styles from "../privacy/page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("delete");
  return { title: t("title") };
}

export default async function DeletePage({ params }: PageProps<"/app/inviti/[id]/elimina">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  if (!(await getCurrentUser())) redirect(`/app/accesso?next=/app/inviti/${id}/elimina`);
  const supabase = await createClient();
  // Decide il database chi può cancellare: gli sposi il loro invito, il titolare quelli dello studio.
  const { data: files } = await supabase.rpc("invitation_files", { p_invitation: id });
  const { data: inv } = await supabase.from("invitations").select("tier, studio_id, published_slug, unlocked_at, content").eq("id", id).maybeSingle();
  if (!files?.length || !inv) notFound();
  const t = await getTranslations("delete");
  return (
    <TaskPage
      invitation={{ id, tier: inv.tier, role: inv.studio_id ? "studio" : "owner" }}
      title={t("title")}
      back={t("back")}
      intro={<p className={styles.text}>{t("intro", { names: coupleNames(inv.content) })}</p>}
    >
      <section className={styles.card}>
        <h2 className={styles.cardTitle}>{t("whatTitle")}</h2>
        <ul className={styles.points}>
          {inv.published_slug && <li>{t("whatOnline")}</li>}
          <li>{t("whatContent")}</li>
          <li>{t("whatGuests")}</li>
          {inv.unlocked_at && <li>{t(inv.studio_id ? "whatCredit" : "whatCode")}</li>}
        </ul>
        {inv.unlocked_at && (
          <Link className={styles.link} href={`/app/inviti/${id}/scarica`}>
            {t("download")}
          </Link>
        )}
      </section>
      <section className={styles.card}>
        <DeleteForm action={deleteInvitation.bind(null, id)} confirm={t("confirm")} submit={t("submit")} />
      </section>
    </TaskPage>
  );
}
