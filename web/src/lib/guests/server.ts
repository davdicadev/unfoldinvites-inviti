import "server-only";
import type { InvitationContent } from "@unfold/templates";
import { UUID } from "@/lib/editor/steps";
import { cloudflareEnv, type D1Like, type D1Statement } from "@/lib/publish/store";
import { createClient } from "@/lib/supabase/server";
import { DAY_KEYS, type DayKey, type Guest, type Reply } from "./rules";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type GuestRole = "owner" | "studio" | "studio_view" | "couple" | "couple_view";

/**
 * L'invito di cui si possono vedere le risposte: il proprio, quelli del proprio studio e, per gli
 * sposi, quello del planner (se lo studio condivide le risposte). Lo decide guest_access nel
 * database, non la sola RLS degli inviti: l'admin legge gli inviti ma mai le risposte.
 */
export async function ownInvitation(id: string, write = false) {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;
  const role = (await supabase.rpc("guest_access", { p_invitation: id })).data as GuestRole | null;
  if (!role || (write && role.endsWith("_view"))) return null;
  const { data } = await supabase.from("invitations").select("id, tier, product, published_slug, unlocked_at, template_id, pin_version, published_at, notify_replies, content").eq("id", id).eq("product", "invitation").maybeSingle();
  return data && { ...data, role, content: data.content as unknown as InvitationContent, supabase };
}

export async function loadGuests(supabase: Supabase, invitationId: string): Promise<Guest[]> {
  const { data, error } = await supabase.from("guests").select("id, household_name, people_count, invited_days, table_label").eq("invitation_id", invitationId).order("created_at").limit(1000);
  if (error) throw new Error(`Lista invitati non disponibile: ${error.message}`);
  return data.map((g) => ({ id: g.id, name: g.household_name, people: g.people_count, days: DAY_KEYS.filter((_, i) => g.invited_days.includes(i)), table: g.table_label }));
}

/** Il database delle risposte: D1 su Cloudflare; in locale un file SQLite accanto agli inviti pubblicati. */
export async function rsvpDb(): Promise<D1Like> {
  const env = await cloudflareEnv();
  if (env?.RSVP) return env.RSVP;
  if (env) throw new Error("Database D1 RSVP non collegato");
  return localDb();
}

let local: D1Like | null = null;
async function localDb(): Promise<D1Like> {
  if (local) return local;
  // Non si importa: su Workers node:sqlite non c'è.
  const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
  const fs = process.getBuiltinModule("node:fs");
  const root = process.env.PUBLISH_DIR ?? `${process.cwd()}/.published`;
  fs.mkdirSync(root, { recursive: true });
  const db = new DatabaseSync(`${root}/rsvp.sqlite`);
  db.exec("PRAGMA busy_timeout = 3000");
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'invite_opens'").get()) {
    const dir = `${process.cwd()}/../workers/inviti/migrations`;
    for (const f of fs.readdirSync(dir).sort()) db.exec(fs.readFileSync(`${dir}/${f}`, "utf8"));
  }
  const statement = (sql: string, args: unknown[] = []): D1Statement => ({
    bind: (...a) => statement(sql, a),
    first: async <T>() => (db.prepare(sql).get(...(args as string[])) as T | undefined) ?? null,
    all: async <T>() => ({ results: db.prepare(sql).all(...(args as string[])) as T[] }),
    run: async () => db.prepare(sql).run(...(args as string[])),
  });
  local = { prepare: (sql) => statement(sql) };
  return local;
}

type Row = { id: string; guest_id: string | null; name: string; days: string; companions: number; children: number; vegetarians: number; allergies: string | null; notes: string | null; lang: string; late: number; updated_at: string };

export async function loadReplies(db: D1Like, invitationId: string): Promise<Reply[]> {
  const { results } = await db
    .prepare("SELECT id, guest_id, name, days, companions, children, vegetarians, allergies, notes, lang, late, updated_at FROM rsvp_responses WHERE invitation_id = ? ORDER BY updated_at DESC LIMIT 2000")
    .bind(invitationId)
    .all<Row>();
  return results.map((r) => ({
    id: r.id,
    guestId: r.guest_id,
    name: r.name,
    days: JSON.parse(r.days) as Partial<Record<DayKey, boolean>>,
    companions: r.companions,
    children: r.children,
    vegetarians: r.vegetarians,
    allergies: r.allergies,
    kitchen: !!r.allergies,
    notes: r.notes,
    lang: r.lang,
    late: !!r.late,
    updatedAt: r.updated_at,
  }));
}

/** Aperture dell'invito: totale e per nucleo della lista. */
export async function loadOpens(db: D1Like, invitationId: string): Promise<{ total: number; byGuest: Record<string, number> }> {
  const { results } = await db.prepare("SELECT guest_id, count FROM invite_opens WHERE invitation_id = ?").bind(invitationId).all<{ guest_id: string; count: number }>();
  return { total: results.reduce((n, r) => n + r.count, 0), byGuest: Object.fromEntries(results.filter((r) => r.guest_id).map((r) => [r.guest_id, r.count])) };
}
