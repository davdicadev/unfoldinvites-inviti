// API interna usata solo dalla piattaforma per pubblicare (protetta da PUBLISH_SECRET).
//   PUT    /_internal/object?key=…     carica un file (chiavi ammesse: templates/, music/, sites/)
//   HEAD   /_internal/object?key=…     esiste?
//   DELETE /_internal/prefix?p=…       cancella tutti i file sotto un prefisso di sites/
//   POST   /_internal/activate          rende online un invito e i suoi link (vecchi = redirect)
//   POST   /_internal/unpublish         toglie un invito e i suoi link

import type { Env, SiteMeta, SlugRecord } from "./index";
import { deleteAllResponses, deleteResponse, listResponses, type RsvpConfig } from "./rsvp";

const KEY = /^(templates\/[a-z0-9-]+\/v\d{1,4}-[0-9a-f]{10}\/[A-Za-z0-9._/-]+|music\/[a-z0-9][a-z0-9._-]{0,80}\.mp3|sites\/[0-9a-f-]{36}\/(index\.html|index\.(?:it|en|es|fr|de|pt|nl|ar)\.html|closing\.html|media\/[0-9a-f-]{36}\.webp))$/;
const SITE_PREFIX = /^sites\/[0-9a-f-]{36}\/(media\/)?$/;
const SLUG = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_BYTES = 25 * 1024 * 1024;

async function authorized(request: Request, secret: string): Promise<boolean> {
  const got = request.headers.get("Authorization") ?? "";
  const want = `Bearer ${secret}`;
  if (!secret || secret.length < 32) return false;
  // Confronto a tempo costante (tramite hash) per non rivelare il segreto.
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(got)), crypto.subtle.digest("SHA-256", enc.encode(want))]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

type ActivateBody = {
  id: string;
  slug: string;
  oldSlugs: string[];
  expiresAt: string;
  lang: string;
  version: number;
  pin: { hash: string; salt: string } | null;
  rsvp: RsvpConfig | null;
};

export async function handleInternal(request: Request, env: Env, url: URL): Promise<Response> {
  if (!(await authorized(request, env.PUBLISH_SECRET))) return new Response("Non autorizzato", { status: 401 });
  const route = url.pathname.replace(/^\/_internal/, "");

  if (route === "/object") {
    const key = url.searchParams.get("key") ?? "";
    if (!KEY.test(key) || key.includes("..")) return json({ error: "chiave non valida" }, 400);
    if (request.method === "HEAD") return new Response(null, { status: (await env.SITES.head(key)) ? 200 : 404 });
    if (request.method === "PUT") {
      const size = Number(request.headers.get("Content-Length") ?? "0");
      if (size > MAX_BYTES) return json({ error: "file troppo grande" }, 413);
      const type = request.headers.get("Content-Type") ?? "application/octet-stream";
      await env.SITES.put(key, await request.arrayBuffer(), { httpMetadata: { contentType: type } });
      return json({ ok: true });
    }
  }

  if (route === "/prefix" && request.method === "DELETE") {
    const prefix = url.searchParams.get("p") ?? "";
    if (!SITE_PREFIX.test(prefix)) return json({ error: "prefisso non valido" }, 400);
    let cursor: string | undefined;
    let deleted = 0;
    do {
      const list = await env.SITES.list({ prefix, cursor });
      const keys = list.objects.map((o) => o.key);
      if (keys.length) await env.SITES.delete(keys);
      deleted += keys.length;
      cursor = list.truncated ? list.cursor : undefined;
    } while (cursor);
    return json({ ok: true, deleted });
  }

  if (route === "/activate" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as ActivateBody | null;
    if (!body || !UUID.test(body.id) || !SLUG.test(body.slug) || !Array.isArray(body.oldSlugs) || !body.oldSlugs.every((s) => SLUG.test(s))
      || Number.isNaN(Date.parse(body.expiresAt))) {
      return json({ error: "dati non validi" }, 400);
    }
    if (!(await env.SITES.head(`sites/${body.id}/index.html`))) return json({ error: "invito non caricato" }, 409);
    // Un link può appartenere a un solo invito.
    for (const s of [body.slug, ...body.oldSlugs]) {
      const cur = await env.SITES.get(`slugs/${s}.json`);
      const rec = cur ? ((await cur.json()) as SlugRecord) : null;
      if (rec?.kind === "site" && rec.id !== body.id) return json({ error: `link già usato: ${s}` }, 409);
    }
    const rsvp = body.rsvp && validRsvpConfig(body.rsvp) ? body.rsvp : null;
    const meta: SiteMeta = { id: body.id, slug: body.slug, expiresAt: body.expiresAt, lang: body.lang, pin: body.pin, version: body.version, rsvp };
    await env.SITES.put(`sites/${body.id}/meta.json`, JSON.stringify(meta), { httpMetadata: { contentType: "application/json" } });
    await env.SITES.put(`slugs/${body.slug}.json`, JSON.stringify({ kind: "site", id: body.id } satisfies SlugRecord), { httpMetadata: { contentType: "application/json" } });
    for (const old of body.oldSlugs) {
      if (old === body.slug) continue;
      await env.SITES.put(`slugs/${old}.json`, JSON.stringify({ kind: "redirect", to: body.slug } satisfies SlugRecord), { httpMetadata: { contentType: "application/json" } });
    }
    return json({ ok: true });
  }

  // Risposte degli ospiti per l'area clienti.
  if (route === "/rsvp") {
    const invitation = url.searchParams.get("invitation") ?? "";
    if (!UUID.test(invitation)) return json({ error: "invito non valido" }, 400);
    if (request.method === "GET") return json({ responses: await listResponses(env, invitation) });
    if (request.method === "DELETE") {
      const id = url.searchParams.get("id") ?? "";
      return json({ ok: await deleteResponse(env, invitation, id) });
    }
  }

  // Invito ritirato dall'admin (abusi o richiesta della coppia): resta su R2, ma non si vede.
  if (route === "/suspend" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as { id: string; suspended: boolean } | null;
    if (!body || !UUID.test(body.id) || typeof body.suspended !== "boolean") return json({ error: "dati non validi" }, 400);
    const obj = await env.SITES.get(`sites/${body.id}/meta.json`);
    if (!obj) return json({ error: "invito non trovato" }, 404);
    const meta = (await obj.json()) as SiteMeta;
    await env.SITES.put(`sites/${body.id}/meta.json`, JSON.stringify({ ...meta, suspended: body.suspended }), { httpMetadata: { contentType: "application/json" } });
    return json({ ok: true });
  }

  if (route === "/unpublish" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as { id: string; slugs: string[] } | null;
    if (!body || !UUID.test(body.id) || !Array.isArray(body.slugs) || !body.slugs.every((s) => SLUG.test(s))) return json({ error: "dati non validi" }, 400);
    await env.SITES.delete(body.slugs.map((s) => `slugs/${s}.json`));
    await deleteAllResponses(env, body.id);
    let cursor: string | undefined;
    do {
      const list = await env.SITES.list({ prefix: `sites/${body.id}/`, cursor });
      if (list.objects.length) await env.SITES.delete(list.objects.map((o) => o.key));
      cursor = list.truncated ? list.cursor : undefined;
    } while (cursor);
    return json({ ok: true });
  }

  return json({ error: "non trovato" }, 404);
}

function validRsvpConfig(c: RsvpConfig): boolean {
  return typeof c.enabled === "boolean"
    && (c.deadline === null || /^\d{4}-\d{2}-\d{2}$/.test(c.deadline))
    && Array.isArray(c.days) && c.days.length >= 1 && c.days.length <= 3
    && c.days.every((d) => /^d[1-3]$/.test(d.id) && /^\d{4}-\d{2}-\d{2}$/.test(d.date))
    && Number.isInteger(c.maxCompanions) && c.maxCompanions >= 0 && c.maxCompanions <= 10
    && !Number.isNaN(Date.parse(c.deleteAfter));
}
