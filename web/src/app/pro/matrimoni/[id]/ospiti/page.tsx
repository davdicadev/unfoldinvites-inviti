import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GuestsView } from "@/app/app/inviti/[id]/ospiti/GuestsView";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("guests"))("metaTitle") };
}

export default async function ProGuestsPage({ params }: PageProps<"/pro/matrimoni/[id]/ospiti">) {
  return <GuestsView id={(await params).id} area="pro" />;
}
