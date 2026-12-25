import type { Metadata } from "next";
import { getTemplate } from "@unfold/templates";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { StartForm, type CatalogItem } from "./StartForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("start");
  return { title: t("metaTitle") };
}

/** D4-Inizia: busta, sposi, versione, giorni e lingue → nuova bozza. */
export default async function StartPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/app/accesso?next=/app/inizia");

  const { data } = await supabase
    .from("templates")
    .select("id, name, collection")
    .eq("product", "invitation")
    .eq("is_published", true)
    .order("sort_order");
  // Solo i template che esistono anche nel codice.
  const catalog: CatalogItem[] = (data ?? []).filter((t) => getTemplate(t.id)?.product === "invitation");

  return <StartForm catalog={catalog} userId={claims.claims.sub} />;
}
