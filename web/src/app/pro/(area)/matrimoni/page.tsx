import { getTranslations } from "next-intl/server";
import { PageHead } from "@/components/pro/PageHead";
import styles from "@/components/pro/Pro.module.css";
import { WeddingGrid } from "@/components/pro/WeddingGrid";
import { requirePartner } from "@/lib/pro/partner";
import { loadWeddings } from "@/lib/pro/weddings";

export async function generateMetadata() {
  return { title: (await getTranslations("pro"))("nav.weddings") };
}

export default async function WeddingsPage() {
  await requirePartner();
  const t = await getTranslations("pro.home");
  return (
    <main className={styles.page}>
      <PageHead title={t("title")} />
      <WeddingGrid weddings={await loadWeddings()} />
    </main>
  );
}
