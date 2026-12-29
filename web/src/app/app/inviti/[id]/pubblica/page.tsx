import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { localizeSchema, sectionCatalog } from "@unfold/templates";
import type { Locale } from "@/i18n/config";
import { homeOf, invitationContext } from "@/lib/invitations/context";
import { trackStep } from "@/lib/launch/funnel";
import { sectionsWithExamples } from "@/lib/editor/examples";
import { loadInvitation } from "@/lib/editor/server";
import { inviteLabel } from "@/lib/publish/url";
import { legalUrls } from "@/lib/site/urls";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { AreaFrame } from "../../../AreaFrame";
import { PublishForm } from "./PublishForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("publish");
  return { title: t("metaTitle") };
}

/** D4-Pubblica: codice regalo (o lista d'attesa) e pubblicazione. Anche "Ripubblica". */
export default async function PublishPage({ params }: PageProps<"/app/inviti/[id]/pubblica">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/app/accesso?next=/app/inviti/${id}/pubblica`);
  const inv = await loadInvitation(id);
  if (!inv) notFound();
  // Gli inviti di uno studio si pubblicano dalla scheda del matrimonio.
  const ctx = await invitationContext(id);
  if (ctx?.studio) redirect(homeOf(ctx, id));
  const { product } = inv.template;
  if (product === "proposal") notFound();
  if (product === "invitation") await trackStep(id, "publish.open");
  const supabase = await createClient();
  const { data: row } = await supabase.from("invitations").select("unlocked_at, published_slug").eq("id", id).maybeSingle();
  const locale = (await getLocale()) as Locale;
  const names = sectionCatalog(localizeSchema(inv.template.schema, locale));
  const examples = sectionsWithExamples(inv.content, inv.template).map((type) => names.find((s) => s.type === type)?.label ?? type);
  const legal = legalUrls(locale);
  const { data: gift } = row?.unlocked_at ? { data: null } : await supabase.rpc("my_gift_link");
  return (
    <AreaFrame task guestsOf={product === "invitation" && inv.tier === "complete" ? inv.id : null}>
    <PublishForm
      id={inv.id}
      product={product}
      tier={inv.tier}
      url={inv.slug ? inviteLabel(inv.slug) : null}
      state={row?.published_slug ? "published" : row?.unlocked_at ? "unlocked" : "locked"}
      termsUrl={legal.terms}
      examples={examples}
      waitlist={{ email: user.email ?? "", joined: gift?.[0]?.waitlisted ?? false, privacyUrl: legal.privacy }}
    />
    </AreaFrame>
  );
}
