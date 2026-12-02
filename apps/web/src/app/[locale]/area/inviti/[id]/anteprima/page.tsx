import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PreviewFrame } from "@/components/wizard/PreviewFrame";
import { loadInvitation } from "@/lib/wizard/server";
import { trackInvitationStep } from "@/lib/admin/funnel";
import "@/styles/wizard.css";

export const metadata: Metadata = { robots: { index: false } };

export default async function PreviewPage({ params }: PageProps<"/[locale]/area/inviti/[id]/anteprima">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const inv = await loadInvitation(id);
  if (!inv) notFound();
  if (inv.status === "draft") await trackInvitationStep(inv.id, "anteprima");
  const t = await getTranslations("wizard");
  return (
    <main id="main" className="preview-page">
      <h1 className="visually-hidden">{t("previewTitle")}</h1>
      <PreviewFrame id={inv.id} languages={inv.content.languages} days={inv.content.days} />
    </main>
  );
}
