import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NewWeddingForm } from "@/components/pro/NewWeddingForm";
import { requirePartner } from "@/lib/pro/partner";
import { envelopeCatalog } from "@/lib/templates/catalog";

export const metadata: Metadata = { title: "Unfold Pro" };

/** WP-Nuovo: i dati della coppia, poi si apre lo stesso editor degli sposi. */
export default async function NewWeddingPage() {
  const { supabase, studio, editor } = await requirePartner();
  if (!editor) redirect("/pro");
  return <NewWeddingForm studio={studio.name} signature={studio.signature} credits={studio.partner_credits} catalog={await envelopeCatalog(supabase)} />;
}
