// Risposte degli ospiti (RSVP), salvate su D1.
// Funziona anche se la piattaforma è spenta: legge la configurazione dal meta.json
// dell'invito su R2 (giorni, data entro cui rispondere, accompagnatori massimi).

import type { Env, SiteMeta } from "./index";

export type RsvpConfig = {
  enabled: boolean;
  deadline: string | null; // AAAA-MM-GG
  days: { id: string; date: string }[];
  maxCompanions: number;
  deleteAfter: string; // ISO: 90 giorni dopo l'ultimo giorno di festa
};

export type RsvpInput = {
  name: unknown;
  days: unknown;
  companions: unknown;
  allergies: unknown;
  allergiesConsent: unknown;
  notes: unknown;
  lang: unknown;
  editId?: unknown;
  editToken?: unknown;
};

export type RsvpRow = {
  id: string;
  invitation_id: string;
  name: string;
  days: string;
  attending: number;
  companions: number;
  allergies: string | null;
  notes: string | null;
  lang: string;
  late: number;
  created_at: string;
  updated_at: string;
};

const LANGS = new Set(["it", "en", "es", "fr", "de", "pt", "nl", "ar"]);
const ID = /^[0-9a-f]{32}$/;
const RATE_LIMIT = 20; // invii all'ora per indirizzo e invito
const MAX_RESPONSES = 2000; // per invito
const MAX_BODY = 4096;

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const randomHex = (bytes: number) => hex(crypto.getRandomValues(new Uint8Array(bytes)).buffer);

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}

/** Testo pulito: spazi ai bordi tolti, caratteri di controllo tolti, lunghezza massima. */
function cleanText(v: unknown, max: number): string | null {
  if (v == null || v === "") return null;
  if (typeof v !== "string") return null;
  // eslint-disable-next-line no-control-regex
  const s = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return s ? s.slice(0, max) : null;
}

/** Oggi in Italia, "AAAA-MM-GG". */
export function todayInRome(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export type Validated = {
  name: string;
  days: Record<string, boolean>;
  attending: boolean;
  companions: number;
  allergies: string | null;
  notes: string | null;
  lang: string;
};

/** Controlla una risposta. Restituisce i dati puliti o il primo errore. */
export function validateRsvp(input: RsvpInput, cfg: RsvpConfig): Validated | { error: string } {
  const name = cleanText(input.name, 80);
  if (!name || name.length < 2) return { error: "name" };
  if (!input.days || typeof input.days !== "object" || Array.isArray(input.days)) return { error: "days" };
  const days: Record<string, boolean> = {};
  for (const d of cfg.days) {
    const v = (input.days as Record<string, unknown>)[d.id];
    if (typeof v !== "boolean") return { error: "days" };
    days[d.id] = v;
  }
  if (Object.keys(input.days as object).some((k) => !(k in days))) return { error: "days" };
  const attending = Object.values(days).some(Boolean);
  const companions = attending ? Number(input.companions ?? 0) : 0;
  if (!Number.isInteger(companions) || companions < 0 || companions > cfg.maxCompanions) return { error: "companions" };
  // Le allergie sono un dato sanitario: si salvano solo con il consenso esplicito.
  const allergiesText = attending ? cleanText(input.allergies, 200) : null;
  if (allergiesText && input.allergiesConsent !== true) return { error: "consent" };
  const lang = typeof input.lang === "string" && LANGS.has(input.lang) ? input.lang : "it";
  return { name, days, attending, companions, allergies: allergiesText, notes: cleanText(input.notes, 500), lang };
}

/** Verifica anti-bot Cloudflare Turnstile. Senza chiave segreta (in locale) passa. */
export async function verifyTurnstile(env: Env, token: unknown, ip: string | null, fetcher: typeof fetch = fetch): Promise<boolean> {
  if (!env.TURNSTILE_SECRET) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const body = new FormData();
  body.set("secret", env.TURNSTILE_SECRET);
  body.set("response", token);
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetcher("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

async function rateLimited(env: Env, request: Request, invitationId: string): Promise<boolean> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  const hour = Math.floor(Date.now() / 3_600_000);
  // Hash con un segreto e il giorno: nel database non resta l'indirizzo.
  const key = await sha256(`${env.PIN_SECRET}:${todayInRome()}:${invitationId}:${ip}`);
  const row = await env.RSVP.prepare("SELECT count, window_start FROM rsvp_rate WHERE key = ?").bind(key).first<{ count: number; window_start: number }>();
  if (!row || row.window_start !== hour) {
    await env.RSVP.prepare("INSERT INTO rsvp_rate (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start")
      .bind(key, hour).run();
    return false;
  }
  if (row.count >= RATE_LIMIT) return true;
  await env.RSVP.prepare("UPDATE rsvp_rate SET count = count + 1 WHERE key = ?").bind(key).run();
  return false;
}

/** POST /r/<invito>: nuova risposta, oppure modifica con editId + editToken. */
export async function handleRsvp(request: Request, env: Env, meta: SiteMeta, hasAccess: boolean): Promise<Response> {
  const cfg = meta.rsvp;
  if (!cfg?.enabled) return json({ error: "closed" }, 404);
  if (!hasAccess) return json({ error: "pin" }, 401);
  // Solo dalla pagina dell'invito (niente invii da altri siti).
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "origin" }, 403);
  if (!(request.headers.get("Content-Type") ?? "").startsWith("application/json")) return json({ error: "type" }, 415);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ error: "size" }, 413);
  let input: RsvpInput;
  try {
    input = JSON.parse(raw);
  } catch {
    return json({ error: "json" }, 400);
  }
  const v = validateRsvp(input, cfg);
  if ("error" in v) return json({ error: v.error }, 422);
  if (!(await verifyTurnstile(env, (input as { turnstile?: unknown }).turnstile, request.headers.get("CF-Connecting-IP")))) {
    return json({ error: "captcha" }, 403);
  }
  if (await rateLimited(env, request, meta.id)) return json({ error: "rate" }, 429);

  const now = new Date().toISOString();
  const late = cfg.deadline && todayInRome() > cfg.deadline ? 1 : 0;
  const values = [v.name, JSON.stringify(v.days), v.attending ? 1 : 0, v.companions, v.allergies, v.notes, v.lang];

  // Modifica di una risposta già data (stesso telefono).
  if (typeof input.editId === "string" && typeof input.editToken === "string") {
    if (!ID.test(input.editId) || !/^[0-9a-f]{64}$/.test(input.editToken)) return json({ error: "edit" }, 403);
    const res = await env.RSVP.prepare(
      "UPDATE rsvp_responses SET name = ?, days = ?, attending = ?, companions = ?, allergies = ?, notes = ?, lang = ?, late = max(late, ?), updated_at = ? WHERE id = ? AND invitation_id = ? AND edit_token_hash = ?",
    ).bind(...values, late, now, input.editId, meta.id, await sha256(input.editToken)).run();
    if (!res.meta.changes) return json({ error: "edit" }, 403);
    return json({ ok: true, id: input.editId, late: !!late });
  }

  const total = await env.RSVP.prepare("SELECT count(*) AS n FROM rsvp_responses WHERE invitation_id = ?").bind(meta.id).first<{ n: number }>();
  if ((total?.n ?? 0) >= MAX_RESPONSES) return json({ error: "full" }, 429);
  const id = randomHex(16);
  const token = randomHex(32);
  await env.RSVP.prepare(
    "INSERT INTO rsvp_responses (id, invitation_id, name, days, attending, companions, allergies, notes, lang, late, edit_token_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(id, meta.id, ...values, late, await sha256(token), now, now).run();
  return json({ ok: true, id, token, late: !!late }, 201);
}

/** Risposte di un invito, per l'area clienti (API interna). */
export async function listResponses(env: Env, invitationId: string): Promise<RsvpRow[]> {
  const { results } = await env.RSVP.prepare(
    "SELECT id, invitation_id, name, days, attending, companions, allergies, notes, lang, late, created_at, updated_at FROM rsvp_responses WHERE invitation_id = ? ORDER BY created_at DESC",
  ).bind(invitationId).all<RsvpRow>();
  return results;
}

export async function deleteResponse(env: Env, invitationId: string, id: string): Promise<boolean> {
  if (!ID.test(id)) return false;
  const res = await env.RSVP.prepare("DELETE FROM rsvp_responses WHERE invitation_id = ? AND id = ?").bind(invitationId, id).run();
  return res.meta.changes > 0;
}

export async function deleteAllResponses(env: Env, invitationId: string): Promise<number> {
  const res = await env.RSVP.prepare("DELETE FROM rsvp_responses WHERE invitation_id = ?").bind(invitationId).run();
  return res.meta.changes;
}

/** Pulizia dei limiti di invio vecchi (più di 2 ore). */
export async function purgeRate(env: Env): Promise<void> {
  const hour = Math.floor(Date.now() / 3_600_000);
  await env.RSVP.prepare("DELETE FROM rsvp_rate WHERE window_start < ?").bind(hour - 2).run();
}
