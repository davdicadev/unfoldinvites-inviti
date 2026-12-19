import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { StepDays } from "@/components/editor/StepDays";
import { StepMusic } from "@/components/editor/StepMusic";
import { StepPhotos } from "@/components/editor/StepPhotos";
import { StepSections } from "@/components/editor/StepSections";
import styles from "@/components/editor/Steps.module.css";
import { musicLibrary } from "@/lib/editor/music";
import { isStep } from "@/lib/editor/steps";

export default async function EditorStep({ params }: PageProps<"/app/inviti/[id]/modifica/[passo]">) {
  const { passo } = await params;
  if (!isStep(passo)) notFound();
  if (passo === "giorni") return <StepDays />;
  if (passo === "sezioni") return <StepSections />;
  if (passo === "foto") return <StepPhotos />;
  if (passo === "musica") {
    const tracks = (await musicLibrary()).map(({ id, title, mood, duration, isBasic, filePath, url }) => ({ id, title, mood, duration, isBasic, filePath, url }));
    return <StepMusic tracks={tracks} />;
  }
  const t = await getTranslations("editor");
  return <p className={styles.soon}>{t("soon")}</p>;
}
