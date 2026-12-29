import { getTranslations } from "next-intl/server";
import { BrandForm } from "@/components/pro/BrandForm";
import { PageHead } from "@/components/pro/PageHead";
import styles from "@/components/pro/Pro.module.css";
import { logoUrl } from "@/lib/invitations/context";
import { requireStudio } from "@/lib/pro/server";

export async function generateMetadata() {
  return { title: (await getTranslations("pro"))("brand.title") };
}

export default async function BrandPage() {
  const { studio, owner } = await requireStudio();
  const t = await getTranslations("pro.brand");
  return (
    <main className={styles.page}>
      <PageHead title={t("title")} intro={t("intro")} back="/pro/studio" />
      <section className={styles.card}>
        {owner ? (
          <BrandForm studio={studio.name} logo={studio.logo_path && logoUrl(studio.logo_path)} signature={studio.signature ?? ""} website={studio.website ?? ""} submit={t("save")} />
        ) : (
          <p className={styles.note}>{t("ownerOnly")}</p>
        )}
      </section>
    </main>
  );
}
