import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { loadInvitation } from "@/lib/editor/server";
import { isStep } from "@/lib/editor/steps";
import { canEdit, homeOf, invitationContext } from "@/lib/invitations/context";
import { getCurrentUser } from "@/lib/supabase/server";
import { PreviewScreen } from "./PreviewScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("preview");
  return { title: t("metaTitle") };
}

/** D4-Anteprima: l'invito a schermo intero, come lo vedranno gli ospiti, con la filigrana. */
export default async function PreviewPage({ params, searchParams }: PageProps<"/app/inviti/[id]/anteprima">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/app/accesso?next=/app/inviti/${id}/anteprima`);
  const inv = await loadInvitation(id);
  const ctx = inv && (await invitationContext(id));
  if (!inv || !ctx) notFound();
  const editing = canEdit(ctx.role);
  const home = homeOf(ctx, id);
  const from = (await searchParams).da;
  const step = typeof from === "string" && isStep(from) ? from : "giorni";
  return (
    <PreviewScreen
      id={inv.id}
      languages={inv.content.languages}
      editing={editing}
      backHref={editing ? `/app/inviti/${inv.id}/modifica/${step}` : home}
      next={ctx.role === "owner" ? { href: `/app/inviti/${inv.id}/pubblica`, studio: false } : ctx.role === "studio" ? { href: home, studio: true } : null}
    />
  );
}
