"use server";

import { isLocalizedValue, type InvitationContent } from "@unfold/templates";
import { writeWithClaude, WritingError } from "@/lib/ai/write";
import { createClient } from "@/lib/supabase/server";
import { catalogFor, loadInvitation } from "./server";
import { UUID } from "./steps";
import { WRITING_LIMIT_DRAFT, WRITING_LIMIT_UNLOCKED, writableFields } from "./writing";

const MAX_NOTE = 400;
const MAX_DATA = 20_000;

export type WriteResult =
  | { ok: true; texts: { path: string; text: string }[]; remaining: number }
  | { ok: false; reason: "limit" | "nothing" | "notFound" | "conflict" | "unavailable" | "refused" | "failed"; remaining?: number };

/** Tutte le stringhe di un valore (testi multilingua compresi). */
function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value.trim());
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

/** Dati per l'assistente: testi nella lingua principale, senza foto né campi tecnici. */
function plain(value: unknown, primary: string): unknown {
  if (isLocalizedValue(value)) return String((value as Record<string, string>)[primary] ?? "");
  if (Array.isArray(value)) return value.map((v) => plain(v, primary));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (["photos", "photo", "src", "id", "enabled", "day", "endpoint"].includes(k)) continue;
      out[k] = plain(v, primary);
    }
    return out;
  }
  return value;
}

/**
 * Aiuto AI: propone i testi (in italiano) di una sezione. Non salva nulla: gli sposi
 * scelgono quali usare e l'editor li salva come ogni altra modifica.
 * Limiti per invito: 10 richieste prima dell'acquisto, 30 dopo; si scala solo se arriva un testo.
 */
export async function writeSection(id: string, index: number, note: string, expectedUpdatedAt: string): Promise<WriteResult> {
  if (!UUID.test(id) || !Number.isInteger(index) || index < 0 || typeof note !== "string") return { ok: false, reason: "notFound" };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { ok: false, reason: "notFound" };
  const inv = await loadInvitation(id);
  if (!inv) return { ok: false, reason: "notFound" };
  // Si lavora su quello che è salvato: l'editor salva prima di chiedere.
  if (inv.updatedAt !== expectedUpdatedAt) return { ok: false, reason: "conflict" };

  const [{ data: row }, { data: usage }] = await Promise.all([
    supabase.from("invitations").select("unlocked_at").eq("id", id).maybeSingle(),
    supabase.from("invitation_writing_help").select("used_draft, used_unlocked").eq("invitation_id", id).maybeSingle(),
  ]);
  const remaining = row?.unlocked_at ? WRITING_LIMIT_UNLOCKED - (usage?.used_unlocked ?? 0) : WRITING_LIMIT_DRAFT - (usage?.used_draft ?? 0);
  if (remaining <= 0) return { ok: false, reason: "limit", remaining: 0 };

  const content = inv.content;
  const primary = content.languages[0];
  const section = (content.sections as { type: string }[])[index];
  const fields = primary === "it" ? writableFields(content, inv.template.schema, index) : [];
  if (!section || !fields.length) return { ok: false, reason: "nothing", remaining };

  // Testi ed esempi del modello: l'assistente non deve prenderli per fatti della coppia.
  const demo = new Set(strings(inv.template.demo.sections).concat(strings(inv.template.demo.event)).filter((s) => s.length > 2));
  const data: Record<string, unknown> = { section: plain(section, primary) };
  if (section.type === "cover") data.event = plain(content.event, primary);
  const exampleValues = [...new Set(strings(data).filter((s) => demo.has(s)))].slice(0, 80);
  if (JSON.stringify(data).length > MAX_DATA) return { ok: false, reason: "failed", remaining };

  const couple = (content.couple ?? { partner1: "", partner2: "" }) as InvitationContent["couple"];
  // Tetto al giorno per persona, contato prima della chiamata: vale anche per richieste in parallelo.
  if ((await supabase.rpc("claim_ai_attempt")).error) return { ok: false, reason: "unavailable", remaining };
  let written: Map<string, string>;
  try {
    written = await writeWithClaude({
      section: catalogFor(inv.template).find((c) => c.type === section.type)?.label ?? section.type,
      couple: { partner1: couple.partner1, partner2: couple.partner2 },
      days: content.days.map((d) => ({ title: String(plain(d.title, primary) ?? ""), date: d.date, main: !!d.main })),
      data,
      exampleValues,
      note: note.trim().slice(0, MAX_NOTE),
      fields: fields.map((f, i) => ({ id: String(i), label: f.label, maxLength: f.maxLength, multiline: f.multiline, current: f.source, example: demo.has(f.source.trim()) })),
    });
  } catch (e) {
    return { ok: false, reason: e instanceof WritingError ? e.code : "failed", remaining };
  }
  const texts = fields.flatMap((f, i) => (written.has(String(i)) ? [{ path: f.path, text: written.get(String(i))! }] : []));
  if (!texts.length) return { ok: false, reason: "failed", remaining };

  const { data: left, error } = await supabase.rpc("claim_writing_help", { p_invitation: id });
  if (error) return { ok: false, reason: error.message.includes("writing_limit") ? "limit" : "failed", remaining: 0 };
  return { ok: true, texts, remaining: left ?? 0 };
}
