import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { envelopeCatalog } from "@/lib/templates/catalog";
import { AreaFrame } from "../AreaFrame";
import { StartForm } from "./StartForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("start");
  return { title: t("metaTitle") };
}

/** D4-Inizia: busta, sposi, versione, giorni e lingue → nuova bozza. */
export default async function StartPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/app/accesso?next=/app/inizia");

  const catalog = await envelopeCatalog(supabase);

  return (
    <AreaFrame task guestsOf={null}>
      <StartForm catalog={catalog} userId={claims.claims.sub} />
    </AreaFrame>
  );
}
