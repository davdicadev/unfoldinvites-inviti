// Risposte degli ospiti (RSVP): POST /_r/<invito>, salvate su D1.
// Funziona anche con l'app e Supabase spenti: giorni, scadenza e accompagnatori massimi sono in
// r/<invito>.json su R2, scritto dall'app alla pubblicazione (web/src/lib/publish/rsvp.ts):
//   { enabled, mode, days: ["d1", …], deadline, maxCompanions, lastDay, deleteAfter, timeZone }
// mode "simple" (Essential): solo nome, presenza e numero di persone; il resto si scarta qui, qualunque
// cosa mandi il telefono. Senza mode (inviti pubblicati prima) vale "full" (Complete).

import { findGuest, guestDays, positions, sha256 } from "./guests.js";

const LANGS = new Set(["it", "en", "es", "fr", "de", "pt", "nl", "ar"]);
const ID = /^[0-9a-f]{32}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
// Largo: molti ospiti sulla stessa rete mobile escono con lo stesso indirizzo.
export const RATE_LIMIT = 60; // invii all'ora per indirizzo e invito
export const MAX_RESPONSES = 2000; // per invito
const MAX_BODY = 8192;

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const randomHex = (bytes) => hex(crypto.getRandomValues(new Uint8Array(bytes)));

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    },
  });
}

/** Testo pulito: senza caratteri di controllo né spazi ai bordi, entro la lunghezza massima. */
function cleanText(v, max) {
  if (typeof v !== "string") return null;
  const s = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return s ? s.slice(0, max) : null;
}

export function today(timeZone, now = new Date()) {
  const fmt = (tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  try {
    return fmt(timeZone || "Europe/Rome");
  } catch {
    return fmt("Europe/Rome");
  }
}

/** Controlla una risposta: i dati puliti oppure { error } con il primo problema. */
export function validate(input, cfg) {
  const name = cleanText(input.name, 160);
  if (!name || name.length < 2) return { error: "name" };
  const given = input.days;
  if (!given || typeof given !== "object" || Array.isArray(given)) return { error: "days" };
  const days = {};
  for (const id of cfg.days) {
    if (!Object.hasOwn(given, id) || typeof given[id] !== "boolean") return { error: "days" };
    days[id] = given[id];
  }
  if (Object.keys(given).length !== cfg.days.length) return { error: "days" };
  const attending = Object.values(days).some(Boolean);
  const count = (v) => (attending ? (v ?? 0) : 0);
  const simple = cfg.mode === "simple";
  const companions = count(input.companions);
  const children = simple ? 0 : count(input.children);
  const vegetarians = simple ? 0 : count(input.vegetarians);
  if (![companions, children, vegetarians].every((n) => Number.isInteger(n) && n >= 0)) return { error: "companions" };
  if (companions + children > cfg.maxCompanions || vegetarians > 1 + companions + children) return { error: "companions" };
  // Le esigenze alimentari sono un dato sanitario: solo con il consenso esplicito.
  const allergies = attending && !simple ? cleanText(input.allergies, 200) : null;
  if (allergies && input.allergiesConsent !== true) return { error: "consent" };
  return { name, days, attending, companions, children, vegetarians, allergies, notes: simple ? null : cleanText(input.notes, 500), lang: LANGS.has(input.lang) ? input.lang : "it" };
}

/** Controllo anti-robot di Cloudflare Turnstile. Senza chiave segreta (in locale) passa. */
async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const body = new FormData();
  body.set("secret", env.TURNSTILE_SECRET);
  body.set("response", token);
  if (ip) body.set("remoteip", ip);
  try {
    const res = await (env.fetch ?? fetch)("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    return (await res.json()).success === true;
  } catch {
    return false;
  }
}

/** Conta l'invio; true se l'indirizzo ha superato il limite di quest'ora. */
async function rateLimited(env, ip, invitation) {
  // IPv6: una casa ha un intero /64.
  const addr = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
  const hour = Math.floor(Date.now() / 3_600_000);
  const key = await sha256(`${env.RATE_SECRET ?? ""}:${hour}:${invitation}:${addr}`);
  const row = await env.RSVP.prepare("INSERT INTO rsvp_rate (key, count, hour) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count").bind(key, hour).first();
  return row.count > RATE_LIMIT;
}

function validConfig(c) {
  return c?.enabled === true && Array.isArray(c.days) && c.days.length > 0 && DATE.test(c.lastDay) && DATE.test(c.deleteAfter) && Number.isInteger(c.maxCompanions);
}

/**
 * Nuova risposta, oppure correzione con editId + editToken (stesso telefono).
 * Con il codice del link personale (guest) la risposta è del nucleo: valgono i suoi giorni e le
 * sue persone, e chi risponde di nuovo, da qualunque telefono, la aggiorna.
 */
export async function handleRsvp(request, env, invitation, readConfig, readGuests = async () => null) {
  if (request.method !== "POST") return json({ error: "method" }, 405);
  // Solo dalla pagina dell'invito, mai da altri siti.
  if (request.headers.get("Origin") !== new URL(request.url).origin) return json({ error: "origin" }, 403);
  if (!(request.headers.get("Content-Type") ?? "").startsWith("application/json")) return json({ error: "type" }, 415);
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BODY) return json({ error: "size" }, 413);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ error: "size" }, 413);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    input = null;
  }
  if (!input || typeof input !== "object") return json({ error: "json" }, 400);

  const cfg = await readConfig();
  if (!validConfig(cfg)) return json({ error: "closed" }, 404);
  const day = today(cfg.timeZone);
  if (day > cfg.lastDay) return json({ error: "closed" }, 410);

  let guest = null;
  // I link personali sono del Complete: con Essential il codice non conta.
  if (input.guest != null && cfg.mode !== "simple") {
    // Contato prima di cercare il codice: niente tentativi a raffica.
    if (await rateLimited(env, request.headers.get("CF-Connecting-IP") ?? "local", invitation)) return json({ error: "rate" }, 429);
    guest = await findGuest(input.guest, readGuests);
    if (!guest) return json({ error: "closed" }, 403);
  }
  const v = validate(input, guest ? { ...cfg, days: guestDays(guest, cfg.days), maxCompanions: guest.people - 1 } : cfg);
  if (v.error) return json({ error: v.error }, 422);

  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  if (!guest && (await rateLimited(env, ip, invitation))) return json({ error: "rate" }, 429);

  // La correzione si controlla prima di Turnstile: se la risposta non c'è più, la pagina
  // può rimandarla come nuova con lo stesso gettone (vale una volta sola).
  let editId = null;
  if (guest) {
    editId = (await env.RSVP.prepare("SELECT id FROM rsvp_responses WHERE invitation_id = ? AND guest_id = ?").bind(invitation, guest.id).first())?.id ?? null;
  } else if (input.editId != null || input.editToken != null) {
    if (typeof input.editId !== "string" || typeof input.editToken !== "string" || !ID.test(input.editId) || !TOKEN.test(input.editToken)) return json({ error: "edit" }, 403);
    const row = await env.RSVP.prepare("SELECT id FROM rsvp_responses WHERE id = ? AND invitation_id = ? AND edit_token_hash = ?").bind(input.editId, invitation, await sha256(input.editToken)).first();
    if (!row) return json({ error: "edit" }, 403);
    editId = row.id;
  }
  if (!(await verifyTurnstile(env, input.turnstile, ip === "local" ? null : ip))) return json({ error: "captcha" }, 403);

  const now = new Date().toISOString();
  const late = DATE.test(cfg.deadline ?? "") && day > cfg.deadline ? 1 : 0;
  // Salvati per posizione: restano giusti anche se poi cambia il numero dei giorni.
  const pos = positions(cfg.days.length);
  const days = Object.fromEntries(cfg.days.flatMap((d, i) => (Object.hasOwn(v.days, d) ? [[pos[i], v.days[d]]] : [])));
  const values = [v.name, JSON.stringify(days), v.attending ? 1 : 0, v.companions, v.children, v.vegetarians, v.allergies, v.notes, v.lang];

  if (editId) {
    await env.RSVP.prepare(
      "UPDATE rsvp_responses SET name = ?, days = ?, attending = ?, companions = ?, children = ?, vegetarians = ?, allergies = ?, notes = ?, lang = ?, late = max(late, ?), delete_after = ?, updated_at = ? WHERE id = ?",
    ).bind(...values, late, cfg.deleteAfter, now, editId).run();
    return json({ ok: true, id: editId, late: !!late });
  }

  const total = await env.RSVP.prepare("SELECT count(*) AS n FROM rsvp_responses WHERE invitation_id = ?").bind(invitation).first();
  if (total.n >= MAX_RESPONSES) return json({ error: "full" }, 429);
  const id = randomHex(16);
  const token = randomHex(32);
  await env.RSVP.prepare(
    "INSERT INTO rsvp_responses (name, days, attending, companions, children, vegetarians, allergies, notes, lang, late, delete_after, updated_at, id, invitation_id, guest_id, edit_token_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(...values, late, cfg.deleteAfter, now, id, invitation, guest?.id ?? null, await sha256(token), now).run();
  return json({ ok: true, id, token, late: !!late }, 201);
}

/**
 * Pulizia di ogni notte: cancella le risposte 90 giorni dopo l'ultimo giorno di festa.
 * Se intanto gli sposi hanno rimandato la festa e ripubblicato, vale la data nuova.
 */
/**
 * File con una data nei metadati (web/src/lib/publish/store.ts): quelli del prefisso già passati.
 * Pochi per volta: gli altri la notte dopo.
 */
export async function due(env, prefix, day, max) {
  const keys = [];
  let cursor;
  do {
    const page = await env.INVITI?.list?.({ prefix, include: ["customMetadata"], cursor });
    keys.push(...(page?.objects ?? []).filter((o) => DATE.test(o.customMetadata?.deleteAfter ?? "") && o.customMetadata.deleteAfter < day).map((o) => o.key));
    cursor = page?.truncated ? page.cursor : undefined;
  } while (cursor && keys.length < max);
  return keys.slice(0, max);
}

export const idOf = (key) => key.slice(2, -5);

/** Inviti scaduti da un mese (x/): via pagine e foto. Restano l'indirizzo e la pagina di saluto. */
export async function purgeExpired(env, readJson, now = new Date()) {
  for (const key of await due(env, "x/", now.toISOString().slice(0, 10), 10)) {
    const id = idOf(key);
    const { photos = [] } = (await readJson(key)) ?? {};
    const pages = [];
    let cursor;
    do {
      const page = await env.INVITI.list({ prefix: `i/${id}/`, cursor });
      pages.push(...page.objects.map((o) => o.key).filter((k) => !k.endsWith("/closing.html")));
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    const keys = [...photos, ...pages, `r/${id}.json`, `n/${id}.json`];
    for (let i = 0; i < keys.length; i += 1000) await env.INVITI.delete(keys.slice(i, i + 1000));
    await env.INVITI.delete(key); // per ultimo: se qualcosa si ferma, si riprova domani
  }
}

export async function purge(env, readConfig, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  const { results } = await env.RSVP.prepare("SELECT DISTINCT invitation_id FROM rsvp_responses WHERE delete_after < ? LIMIT 40").bind(day).all();
  for (const { invitation_id: invitation } of results) {
    const cfg = await readConfig(invitation);
    if (DATE.test(cfg?.deleteAfter ?? "") && cfg.deleteAfter >= day) {
      await env.RSVP.prepare("UPDATE rsvp_responses SET delete_after = ? WHERE invitation_id = ?").bind(cfg.deleteAfter, invitation).run();
    } else {
      await env.RSVP.prepare("DELETE FROM rsvp_responses WHERE invitation_id = ? AND delete_after < ?").bind(invitation, day).run();
      await env.RSVP.prepare("DELETE FROM rsvp_notices WHERE invitation_id = ?").bind(invitation).run();
      await env.INVITI?.delete?.(`n/${invitation}.json`);
    }
  }
  // Liste invitati copiate su R2 (g/): la data è nei metadati del file (web/src/lib/publish/store.ts).
  let cursor;
  do {
    const page = await env.INVITI?.list?.({ prefix: "g/", include: ["customMetadata"], cursor });
    const old = (page?.objects ?? []).filter((o) => DATE.test(o.customMetadata?.deleteAfter ?? "") && o.customMetadata.deleteAfter < day).map((o) => o.key);
    if (old.length) await env.INVITI.delete(old);
    cursor = page?.truncated ? page.cursor : undefined;
  } while (cursor);
  await env.RSVP.prepare("DELETE FROM invite_opens WHERE delete_after < ?").bind(day).run();
  await env.RSVP.prepare("DELETE FROM rsvp_rate WHERE hour < ?").bind(Math.floor(now.getTime() / 3_600_000) - 1).run();
}
