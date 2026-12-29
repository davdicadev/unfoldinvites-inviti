"use server";

import { createClient } from "@/lib/supabase/server";
import { translateWithClaude, TranslationError } from "@/lib/translate/claude";
import { localizedFields } from "./localized";
import { loadInvitation } from "./server";
import { AUTO_TRANSLATION_LIMIT, UUID } from "./steps";

/** Testi per richiesta: oltre, l'invito è anomalo (o un abuso). */
const MAX_ITEMS = 300;

export type AutoTranslateResult =
  | { ok: true; translations: { path: string; text: string }[]; remaining: number }
  | { ok: false; reason: "locked" | "limit" | "nothing" | "notFound" | "unavailable" | "refused" | "failed" | "conflict"; remaining?: number };

/**
 * Traduzione automatica IT → EN, solo per inviti acquistati e al massimo 10 volte.
 * Traduce i testi senza inglese e quelli cambiati in italiano dall'ultima traduzione automatica.
 * Restituisce le traduzioni: le salva l'editor, come ogni altra modifica (gli sposi le rivedono).
 */
export async function autoTranslate(id: string, expectedUpdatedAt: string): Promise<AutoTranslateResult> {
  if (!UUID.test(id)) return { ok: false, reason: "notFound" };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { ok: false, reason: "notFound" };
  const inv = await loadInvitation(id);
  if (!inv) return { ok: false, reason: "notFound" };
  // Si traduce quello che è salvato: l'editor salva prima di chiedere.
  if (inv.updatedAt !== expectedUpdatedAt) return { ok: false, reason: "conflict" };

  const { data: row } = await supabase.from("invitations").select("unlocked_at").eq("id", id).maybeSingle();
  if (!row?.unlocked_at) return { ok: false, reason: "locked" };
  const { data: usage } = await supabase.from("invitation_translations").select("used, sources").eq("invitation_id", id).maybeSingle();
  const remaining = AUTO_TRANSLATION_LIMIT - (usage?.used ?? 0);
  if (remaining <= 0) return { ok: false, reason: "limit", remaining: 0 };
  if (!inv.content.languages.includes("en") || inv.content.languages[0] !== "it") return { ok: false, reason: "nothing", remaining };

  const sources = (usage?.sources ?? {}) as Record<string, string>;
  const todo = localizedFields(inv.content, inv.template.schema, "en").filter((f) => !f.target.trim() || (sources[f.path] !== undefined && sources[f.path] !== f.source));
  if (!todo.length) return { ok: false, reason: "nothing", remaining };
  if (todo.length > MAX_ITEMS) return { ok: false, reason: "failed", remaining };

  // Tetto al giorno per persona, contato prima della chiamata: vale anche per richieste in parallelo.
  if ((await supabase.rpc("claim_ai_attempt")).error) return { ok: false, reason: "unavailable", remaining };
  let translated: Map<string, string>;
  try {
    translated = await translateWithClaude(todo.map((f, i) => ({ id: String(i), text: f.source, maxLength: f.maxLength, label: f.label })));
  } catch (e) {
    return { ok: false, reason: e instanceof TranslationError ? e.code : "failed", remaining };
  }
  const translations = todo.flatMap((f, i) => (translated.has(String(i)) ? [{ path: f.path, text: translated.get(String(i))! }] : []));
  if (!translations.length) return { ok: false, reason: "failed", remaining };

  // Si scala una traduzione solo se è andata a buon fine (atomico: niente oltre le 10).
  const done = Object.fromEntries(todo.filter((_, i) => translated.has(String(i))).map((f) => [f.path, f.source]));
  const { data: left, error } = await supabase.rpc("claim_auto_translation", { p_invitation: id, p_sources: done });
  if (error) return { ok: false, reason: error.message.includes("translation_limit") ? "limit" : "failed", remaining: 0 };
  return { ok: true, translations, remaining: left ?? 0 };
}

/** Scelta fatta prima dell'acquisto: tradurre in automatico l'invito appena acquistato. */
export async function setAutoTranslateChoice(id: string, wanted: boolean): Promise<{ ok: boolean }> {
  if (!UUID.test(id) || typeof wanted !== "boolean") return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_auto_translate", { p_invitation: id, p_wanted: wanted });
  return { ok: !error };
}
