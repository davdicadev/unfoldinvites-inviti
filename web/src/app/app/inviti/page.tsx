import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { InvitationList } from "../InvitationList";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("home");
  return { title: t("invitations") };
}

export default async function InvitationsPage({ searchParams }: PageProps<"/app/inviti">) {
  return <InvitationList deleted={!!(await searchParams).cancellato} />;
}
