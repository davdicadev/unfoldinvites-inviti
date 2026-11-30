import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { effectivePrice, type Price, type PriceRow } from "./pricing";

/** Prezzi in vigore adesso, per id ("invitation:complete", "save_the_date", …). Uno solo per richiesta. */
export const getPrices = cache(async (): Promise<Record<string, Price & { row: PriceRow }>> => {
  const supabase = await createClient();
  const { data } = await supabase.from("product_prices").select("*").order("sort_order");
  const now = Date.now();
  return Object.fromEntries((data ?? []).map((r) => [r.id, { ...effectivePrice(r as PriceRow, now), row: r as PriceRow }]));
});
