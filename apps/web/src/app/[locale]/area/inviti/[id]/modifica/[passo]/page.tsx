import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { StepFoto } from "@/components/wizard/StepFoto";
import { StepGiorni } from "@/components/wizard/StepGiorni";
import { StepLingue } from "@/components/wizard/StepLingue";
import { StepLink } from "@/components/wizard/StepLink";
import { StepMusica, type Track } from "@/components/wizard/StepMusica";
import { StepPagine } from "@/components/wizard/StepPagine";
import { createClient } from "@/lib/supabase/server";
import { loadInvitation } from "@/lib/wizard/server";
import { trackInvitationStep } from "@/lib/admin/funnel";
import { isStep } from "@/lib/wizard/steps";

export default async function WizardStep({ params }: PageProps<"/[locale]/area/inviti/[id]/modifica/[passo]">) {
  const { locale, id, passo } = await params;
  setRequestLocale(locale);
  if (!isStep(passo)) notFound();
  const inv = await loadInvitation(id);
  if (!inv) notFound();
  if (inv.status === "draft") await trackInvitationStep(inv.id, passo);

  switch (passo) {
    case "giorni":
      return <StepGiorni />;
    case "pagine": {
      // Contenuti di partenza per le pagine che si aggiungono: quelli di esempio del template.
      const defaults = Object.fromEntries(inv.template.demo.sections.map((s) => [s.type, s]));
      return <StepPagine sectionDefaults={defaults} />;
    }
    case "foto":
      return <StepFoto />;
    case "musica": {
      const supabase = await createClient();
      const { data } = await supabase.from("music_tracks").select("id, title, mood, duration_seconds, min_tier, storage_path").eq("is_active", true).order("sort_order");
      const tracks: Track[] = (data ?? []).map((r) => ({
        id: r.id, title: r.title, mood: r.mood, duration: r.duration_seconds, minTier: r.min_tier,
        url: supabase.storage.from("music").getPublicUrl(r.storage_path).data.publicUrl,
      }));
      return <StepMusica tracks={tracks} />;
    }
    case "lingue":
      return <StepLingue />;
    case "link": {
      const supabase = await createClient();
      const { data: row } = await supabase.from("invitations").select("pin, slug_changes").eq("id", id).single();
      return <StepLink initialSlug={inv.slug} initialPin={row?.pin ?? null} slugChangesLeft={inv.status === "published" ? 5 - (row?.slug_changes ?? 0) : null} />;
    }
  }
}
