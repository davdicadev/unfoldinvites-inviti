import "server-only";
import { getTemplate } from "@unfold/templates";
import { cache } from "react";
import { rsvpDb } from "@/lib/guests/server";
import { coupleNames } from "@/lib/invitations/notice";
import { todayInRome } from "@/lib/invitations/start-rules";
import { weddingState, type WeddingState } from "./rules";
import { requireStudio } from "./server";

export type Wedding = {
  id: string;
  names: string;
  date: string | null;
  place: string;
  template: string;
  collection: string;
  languages: string[];
  state: WeddingState;
  sentAt: string | null;
  openedAt: string | null;
  openComments: number;
  /** Cosa manca in bozza, per la nota sulla scheda. */
  missing: Array<"photos" | "music">;
  replies: number;
  people: number;
};
type Json = Record<string, unknown> | null;

/** Tutti i matrimoni dello studio, dal più vicino. */
export const loadWeddings = cache(async (): Promise<Wedding[]> => {
  const { supabase, studio } = await requireStudio();
  const { data, error } = await supabase
    .from("invitations")
    .select("id, template_id, event_date, languages, published_slug, couple:content->couple, event:content->event, music:content->music, invitation_access(sent_at, last_opened_at, token_used_at), review_comments(status), guests(people_count)")
    .eq("studio_id", studio.id)
    .eq("product", "invitation")
    .neq("status", "archived")
    .order("event_date")
    .limit(500);
  if (error) throw new Error(`Matrimoni non disponibili: ${error.message}`);
  const [counts, drafts] = await Promise.all([
    replyCounts(data.filter((i) => i.published_slug).map((i) => i.id)),
    supabase.from("invitations").select("id, content").eq("studio_id", studio.id).is("published_slug", null).neq("status", "archived").limit(100),
  ]);
  const withPhotos = new Set((drafts.data ?? []).filter((d) => JSON.stringify(d.content).includes('"upload://')).map((d) => d.id));
  const today = todayInRome();
  return data.map((i) => {
    const access = i.invitation_access[0];
    const sentAt = access?.sent_at ?? null;
    const event = i.event as Json;
    return {
      id: i.id,
      names: coupleNames({ couple: i.couple }),
      date: i.event_date,
      place: String(event?.place ?? ""),
      template: getTemplate(i.template_id)?.name ?? "",
      collection: getTemplate(i.template_id)?.id.split("-")[0] ?? "",
      languages: i.languages,
      state: weddingState({ date: i.event_date, online: !!i.published_slug, sentAt, approvedAt: access?.token_used_at ?? null }, today),
      sentAt,
      openedAt: access?.last_opened_at ?? null,
      openComments: i.review_comments.filter((c) => c.status === "open").length,
      missing: i.published_slug ? [] : [...(withPhotos.has(i.id) ? [] : ["photos" as const]), ...(i.music ? [] : ["music" as const])],
      replies: counts.get(i.id) ?? 0,
      people: i.guests.reduce((n, g) => n + g.people_count, 0),
    };
  });
});

const marks = (n: number) => Array(n).fill("?").join(", ");
const PAGE = 90; // D1 accetta al massimo 100 valori per richiesta

/** Risposte arrivate per invito. */
async function replyCounts(ids: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!ids.length) return out;
  const db = await rsvpDb();
  for (let i = 0; i < ids.length; i += PAGE) {
    const page = ids.slice(i, i + PAGE);
    const { results } = await db.prepare(`SELECT invitation_id AS id, count(*) AS n FROM rsvp_responses WHERE invitation_id IN (${marks(page.length)}) GROUP BY invitation_id`).bind(...page).all<{ id: string; n: number }>();
    for (const r of results) out.set(r.id, r.n);
  }
  return out;
}

export type LatestReply = { id: string; name: string; invitation: string; coming: boolean; extra: number; lang: string };

/** Ultime risposte in tutti i matrimoni dello studio (WP-Mobile). Senza esigenze alimentari. */
export async function latestReplies(ids: string[], limit = 5): Promise<LatestReply[]> {
  const page = ids.slice(0, PAGE);
  if (!page.length) return [];
  const { results } = await (await rsvpDb())
    .prepare(`SELECT id, name, invitation_id, days, companions + children AS extra, lang FROM rsvp_responses WHERE invitation_id IN (${marks(page.length)}) ORDER BY updated_at DESC LIMIT ${limit}`)
    .bind(...page)
    .all<{ id: string; name: string; invitation_id: string; days: string; extra: number; lang: string }>();
  return results.map((r) => ({ id: r.id, name: r.name, invitation: r.invitation_id, coming: Object.values(JSON.parse(r.days) as Record<string, boolean>).some(Boolean), extra: r.extra, lang: r.lang }));
}
