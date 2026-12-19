import { redirect } from "next/navigation";

// L'invito si apre nell'editor; l'area dell'invito (D4-Dashboard) arriva nella Fase 3.
export default async function InvitationPage({ params }: PageProps<"/app/inviti/[id]">) {
  const { id } = await params;
  redirect(`/app/inviti/${id}/modifica/giorni`);
}
