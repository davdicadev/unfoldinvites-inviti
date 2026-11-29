import { redirect } from "@/i18n/navigation";

export default async function InvitationHome({ params }: PageProps<"/[locale]/area/inviti/[id]">) {
  const { locale, id } = await params;
  redirect({ href: `/area/inviti/${id}/modifica/giorni`, locale });
}
