"use server";

import { getLocale } from "next-intl/server";
import { answerHelp, type HelpAnswer, type HelpTurn } from "@/lib/ai/help";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

const MAX_QUESTION = 500;
const MAX_TURNS = 4;
const cut = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export type AskResult = ({ ok: true } & HelpAnswer) | { ok: false; limit?: boolean };

/** Una domanda all'assistente. Le conversazioni non si salvano: gli scambi prima li tiene la pagina. */
export async function askHelp(question: string, history: HelpTurn[]): Promise<AskResult> {
  const q = cut(question, MAX_QUESTION);
  const user = await getCurrentUser();
  if (!q || !user) return { ok: false };
  const supabase = await createClient();
  const { error: limit } = await supabase.rpc("claim_ai_attempt");
  if (limit) return { ok: false, limit: limit.message.includes("ai_daily_limit") };
  const { data } = await supabase.from("invitations").select("tier, published_slug, unlocked_at, event_date").eq("owner_id", user.id).eq("product", "invitation").order("created_at", { ascending: false }).limit(1).maybeSingle();
  const turns = (Array.isArray(history) ? history : []).slice(-MAX_TURNS).map((h) => ({ q: cut(h?.q, MAX_QUESTION), a: cut(h?.a, 1200) }));
  try {
    return {
      ok: true,
      ...(await answerHelp({
        question: q,
        history: turns,
        lang: (await getLocale()) === "en" ? "en" : "it",
        invitation: data && { level: data.tier, state: data.published_slug ? "online" : data.unlocked_at ? "sbloccato, non ancora pubblicato" : "bozza", eventDate: data.event_date },
      })),
    };
  } catch {
    return { ok: false };
  }
}
