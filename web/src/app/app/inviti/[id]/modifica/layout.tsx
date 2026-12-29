import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { localizeSchema, sectionCatalog } from "@unfold/templates";
import { EditorProvider } from "@/components/editor/EditorContext";
import { EditorShell } from "@/components/editor/EditorShell";
import { loadInvitation, sectionDefaults } from "@/lib/editor/server";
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
  // Etichette dei campi nella lingua dell'interfaccia; i contenuti restano nelle lingue dell'invito.
  const schema = localizeSchema(inv.template.schema, await getLocale());
  return (
    <EditorProvider
      id={inv.id}
      assetBase={assetBase(inv.template)}
      templateName={inv.template.name}
      product={inv.template.product}
      unlocked={inv.unlocked}
      schema={schema}
      catalog={sectionCatalog(schema)}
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
