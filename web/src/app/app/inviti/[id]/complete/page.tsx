import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { UUID } from "@/lib/editor/steps";
import { formatPrice, UPGRADE_PRICE } from "@/lib/pricing";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { AreaFrame } from "../../../AreaFrame";
import { UpgradeForm } from "./UpgradeForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("toComplete");
  return { title: t("metaTitle") };
}

/** Da Essential (già sbloccato o pubblicato) a Complete: si paga la differenza; prima di Stripe, con un codice Complete. */
export default async function ToCompletePage({ params }: PageProps<"/app/inviti/[id]/complete">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/app/accesso?next=/app/inviti/${id}/complete`);
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data: inv } = await supabase
    .from("invitations")
    .select("id, tier, product, owner_id, studio_id, unlocked_at, published_slug")
    .eq("id", id)
    .maybeSingle();
  if (!inv || inv.product !== "invitation" || inv.owner_id !== user.id || inv.studio_id) notFound();
  // Non ancora sbloccato: la versione si cambia nell'editor, gratis. Già Complete: niente da fare.
  if (!inv.unlocked_at || inv.tier === "complete") redirect(`/app/inviti/${id}/modifica/giorni`);
  const price = formatPrice(UPGRADE_PRICE, await getLocale());
  return (
    <AreaFrame task guestsOf={null}>
      <UpgradeForm id={inv.id} price={price} published={!!inv.published_slug} />
    </AreaFrame>
  );
}
