import "server-only";
import { getTemplate } from "@unfold/templates";
import type { createClient } from "@/lib/supabase/server";
import { assetBase } from "./index";

export type CatalogItem = { id: string; name: string; collection: string; preview: string | null };

/** Le buste tra cui scegliere: pubblicate nel catalogo e presenti nel codice. */
export async function envelopeCatalog(supabase: Awaited<ReturnType<typeof createClient>>): Promise<CatalogItem[]> {
  const { data } = await supabase.from("templates").select("id, name, collection").eq("product", "invitation").eq("is_published", true).order("sort_order");
  return (data ?? []).flatMap((t) => {
    const def = getTemplate(t.id);
    if (def?.product !== "invitation") return [];
    return [{ ...t, preview: def.envelopePreview ? `${assetBase(def)}${def.envelopePreview}` : null }];
  });
}
