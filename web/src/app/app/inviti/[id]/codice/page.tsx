import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { UUID } from "@/lib/editor/steps";
import { AreaFrame } from "../../../AreaFrame";
import { UnlockForm } from "./UnlockForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("unlock");
  return { title: t("metaTitle") };
}

/** Codice regalo usato prima di pubblicare: sblocca l'invito (e con il Complete crea Save the Date e Pop-Up). */
export default async function UnlockPage({ params }: PageProps<"/app/inviti/[id]/codice">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/app/accesso?next=/app/inviti/${id}/codice`);
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data: inv } = await supabase
    .from("invitations")
    .select("id, tier, product, owner_id, studio_id, unlocked_at")
    .eq("id", id)
    .maybeSingle();
  if (!inv || inv.product !== "invitation" || inv.owner_id !== user.id || inv.studio_id) notFound();
  if (inv.unlocked_at) redirect("/app");
  return (
    <AreaFrame task guestsOf={inv.tier === "complete" ? inv.id : null}>
      <UnlockForm id={inv.id} tier={inv.tier} />
    </AreaFrame>
  );
}
