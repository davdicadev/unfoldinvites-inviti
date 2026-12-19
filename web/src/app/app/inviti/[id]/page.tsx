import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ButtonLink, Card } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import styles from "../../page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("draft");
  return { title: t("metaTitle") };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Provvisoria: qui arriva l'editor a 6 passi (D4-Editor), nel prossimo passo.
export default async function DraftPage({ params }: PageProps<"/app/inviti/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect(`/app/accesso?next=/app/inviti/${id}`);

  const { data } = await supabase.from("invitations").select("id, tier").eq("id", id).maybeSingle();
  if (!data) notFound();
  const t = await getTranslations("draft");
  const tierName = data.tier === "complete" ? "Complete" : "Essential";

  return (
    <div className={styles.page}>
      <header className={styles.band}>
        <p className="eyebrow eyebrow-light">{t("eyebrow")}</p>
        <h1 className={`title ${styles.heroTitle}`}>
          {t("titleStart")} <em>{t("titleEmphasis")}</em>
        </h1>
      </header>
      <main className={styles.body}>
        <Card>
          <p className="eyebrow">{t("tier", { tier: tierName })}</p>
          <p className="text">{t("text")}</p>
        </Card>
        <ButtonLink href={`/frame/invito/${data.id}`} target="_blank" block>
          {t("preview")}
        </ButtonLink>
        <ButtonLink href="/app" variant="secondary" block>
          {t("back")}
        </ButtonLink>
      </main>
    </div>
  );
}
