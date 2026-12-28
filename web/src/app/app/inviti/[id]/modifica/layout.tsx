import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { EditorProvider } from "@/components/editor/EditorContext";
import { EditorShell } from "@/components/editor/EditorShell";
import { catalogFor, loadInvitation, sectionDefaults } from "@/lib/editor/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { assetBase } from "@/lib/templates";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("editor");
  return { title: t("metaTitle") };
}

export default async function EditorLayout({ children, params }: LayoutProps<"/app/inviti/[id]/modifica">) {
  const { id } = await params;
  if (!(await getCurrentUser())) redirect(`/app/accesso?next=/app/inviti/${id}/modifica/giorni`);
  const inv = await loadInvitation(id);
  if (!inv) notFound();
  // Save the Date e Pop-Up inclusi: il loro editor arriva con la Fase 5; per ora l'anteprima.
  if (inv.template.product !== "invitation") redirect(`/app/inviti/${id}/anteprima`);
  return (
    <EditorProvider
      id={inv.id}
      assetBase={assetBase(inv.template)}
      templateName={inv.template.name}
      product={inv.template.product}
      unlocked={inv.unlocked}
      schema={inv.template.schema}
      catalog={catalogFor(inv.template)}
      sectionDefaults={sectionDefaults(inv.template, inv.content.languages)}
      icons={inv.template.icons}
      initialContent={inv.content}
      initialUpdatedAt={inv.updatedAt}
      initialSlug={inv.slug}
    >
      <EditorShell>{children}</EditorShell>
    </EditorProvider>
  );
}
