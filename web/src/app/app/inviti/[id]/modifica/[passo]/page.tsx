import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { StepDays } from "@/components/editor/StepDays";
import { StepLanguages } from "@/components/editor/StepLanguages";
import { StepLink } from "@/components/editor/StepLink";
import { StepMusic } from "@/components/editor/StepMusic";
import { StepSections } from "@/components/editor/StepSections";
import styles from "@/components/editor/Steps.module.css";
import { musicLibrary } from "@/lib/editor/music";
import { isStep } from "@/lib/editor/steps";
import { invitationPin } from "@/lib/invitations/pin";
import { trackStep } from "@/lib/launch/funnel";
import { createClient } from "@/lib/supabase/server";

export default async function EditorStep({ params }: PageProps<"/app/inviti/[id]/modifica/[passo]">) {
  const { id, passo } = await params;
  if (passo === "foto") redirect(`/app/inviti/${id}/modifica/sezioni`);
  if (!isStep(passo)) notFound();
  await trackStep(id, `step.${passo}`);
  if (passo === "giorni") return <StepDays />;
  if (passo === "sezioni") {
    const supabase = await createClient();
    const [{ data: inv }, { data: usage }] = await Promise.all([
      supabase.from("invitations").select("unlocked_at").eq("id", id).maybeSingle(),
      supabase.from("invitation_writing_help").select("used_draft, used_unlocked").eq("invitation_id", id).maybeSingle(),
    ]);
    const unlocked = !!inv?.unlocked_at;
    return <StepSections writing={{ unlocked, used: (unlocked ? usage?.used_unlocked : usage?.used_draft) ?? 0 }} />;
  }
  if (passo === "musica") {
    const tracks = (await musicLibrary()).map(({ id, title, mood, duration, isBasic, filePath, url }) => ({ id, title, mood, duration, isBasic, filePath, url }));
    return <StepMusic tracks={tracks} />;
  }
  if (passo === "lingue") {
    const supabase = await createClient();
    const [{ data: inv }, { data: usage }] = await Promise.all([
      supabase.from("invitations").select("unlocked_at").eq("id", id).maybeSingle(),
      supabase.from("invitation_translations").select("used, wanted").eq("invitation_id", id).maybeSingle(),
    ]);
    return <StepLanguages unlocked={!!inv?.unlocked_at} used={usage?.used ?? 0} wanted={usage?.wanted ?? false} />;
  }
  if (passo === "link") {
    const supabase = await createClient();
    const { data: inv } = await supabase.from("invitations").select("pin_version").eq("id", id).maybeSingle();
    return <StepLink pin={await invitationPin(id, inv?.pin_version ?? null)} />;
  }
  const t = await getTranslations("editor");
  return <p className={styles.soon}>{t("soon")}</p>;
}
