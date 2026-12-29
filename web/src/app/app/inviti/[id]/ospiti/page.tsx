import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GuestsView } from "./GuestsView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("guests");
  return { title: t("metaTitle") };
}

export default async function GuestsPage({ params }: PageProps<"/app/inviti/[id]/ospiti">) {
  return <GuestsView id={(await params).id} area="app" />;
}
