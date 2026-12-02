// Worker degli inviti pubblicati (unfoldinvites.com/<link>).
//
// Gli inviti sono file statici su R2, generati dalla piattaforma alla pubblicazione.
// Questo Worker non dipende da Supabase né da Vercel: se la piattaforma è spenta,
// gli inviti restano online.
//
// Struttura su R2
//   templates/<id>/v<n>/…          CSS, JS, font e foto d'esempio del template (immutabili)
//   music/<file>.mp3                brani della libreria
//   sites/<invito>/index.html       l'invito
//   sites/<invito>/closing.html     la pagina di chiusura (dopo la scadenza)
//   sites/<invito>/media/<file>     le foto degli sposi
//   sites/<invito>/meta.json        { slug, expiresAt, pin?, purged? }
//   slugs/<link>.json               { kind: "site", id } oppure { kind: "redirect", to }

import { pinCookieName, pinCookieValue, pinPage, verifyPin } from "./pin";
import { handleInternal } from "./internal";
import { purgeExpired } from "./purge";
import { handleRsvp, type RsvpConfig } from "./rsvp";

export interface Env {
  SITES: R2Bucket;
  RSVP: D1Database;
  ORIGIN: string;
  PUBLISH_SECRET: string;
  PIN_SECRET: string;
  /** Chiave segreta Turnstile per il modulo RSVP. Senza (in locale) la verifica si salta. */
  TURNSTILE_SECRET?: string;
}

export type SiteMeta = {
  id: string;
  slug: string;
  expiresAt: string;
  lang: string;
  pin?: { hash: string; salt: string } | null;
  purged?: boolean;
  rsvpPurged?: boolean;
  /** Ritirato dall'admin: non si vede finché non torna online. */
  suspended?: boolean;
  version: number;
  rsvp?: RsvpConfig | null;
};

export type SlugRecord = { kind: "site"; id: string } | { kind: "redirect"; to: string };

const SLUG = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MEDIA_FILE = /^[0-9a-f-]{36}\.webp$/;
const ASSET_PATH = /^[a-z0-9-]+\/v\d{1,4}-[0-9a-f]{10}\/[A-Za-z0-9._/-]+$/;
const MUSIC_FILE = /^[a-z0-9][a-z0-9._-]{0,80}\.mp3$/;

/** CSP dell'invito: solo risorse dello stesso dominio, niente iframe esterni. */
const INVITE_CSP = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-src https://challenges.cloudflare.com",
  "frame-ancestors 'none'",
].join("; ");

function htmlHeaders(extra: Record<string, string> = {}): Headers {
  return new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": INVITE_CSP,
    "X-Robots-Tag": "noindex, nofollow",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    // Le ripubblicazioni devono vedersi subito; il PIN rende la pagina personale.
    "Cache-Control": "private, no-cache",
    ...extra,
  });
}

/** Invito ritirato: una pagina semplice, senza nomi né dettagli. */
function unavailable(lang: string): Response {
  const en = lang === "en";
  const title = en ? "This invitation is not available" : "Questo invito non è disponibile";
  const text = en ? "Please contact the couple who sent you the link." : "Contattate gli sposi che vi hanno mandato il link.";
  const html = `<!doctype html><html lang="${en ? "en" : "it"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FBF8F2;color:#1F2A22;font:17px/1.5 Georgia,serif;text-align:center;padding:24px}h1{font-weight:400;font-size:26px;margin:0 0 8px}p{color:#55554F;margin:0}</style></head>
<body><main><h1>${title}</h1><p>${text}</p></main></body></html>`;
  return new Response(html, { status: 410, headers: htmlHeaders() });
}

function notFound(): Response {
  return new Response("Invito non trovato", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });
}

async function readJson<T>(env: Env, key: string): Promise<T | null> {
  const obj = await env.SITES.get(key);
  if (!obj) return null;
  try {
    return (await obj.json()) as T;
  } catch {
    return null;
  }
}

function isExpired(meta: SiteMeta, now = Date.now()): boolean {
  return Date.parse(meta.expiresAt) <= now;
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

async function hasPinAccess(request: Request, env: Env, meta: SiteMeta): Promise<boolean> {
  if (!meta.pin) return true;
  const cookie = readCookie(request, pinCookieName(meta.id));
  return cookie !== null && cookie === (await pinCookieValue(env.PIN_SECRET, meta));
}

/** File statico da R2, con gli header giusti. */
async function serveObject(env: Env, key: string, opts: { immutable?: boolean; type?: string } = {}): Promise<Response> {
  const obj = await env.SITES.get(key);
  if (!obj) return notFound();
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  if (opts.type) headers.set("Content-Type", opts.type);
  headers.set("ETag", obj.httpEtag);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Cache-Control", opts.immutable ? "public, max-age=31536000, immutable" : "private, max-age=3600");
  return new Response(obj.body, { headers });
}

async function serveInvite(request: Request, env: Env, slug: string, sub: string | null): Promise<Response> {
  const record = await readJson<SlugRecord>(env, `slugs/${slug}.json`);
  if (!record) return proxy(request, env);
  if (record.kind === "redirect") {
    if (!SLUG.test(record.to)) return notFound();
    const url = new URL(request.url);
    return Response.redirect(`${url.origin}/${record.to}`, 301);
  }
  const meta = await readJson<SiteMeta>(env, `sites/${record.id}/meta.json`);
  if (!meta) return notFound();

  if (meta.suspended) return sub ? notFound() : unavailable(meta.lang);
  if (isExpired(meta)) {
    if (sub) return notFound();
    const closing = await env.SITES.get(`sites/${meta.id}/closing.html`);
    return closing ? new Response(closing.body, { headers: htmlHeaders() }) : notFound();
  }

  if (meta.pin) {
    if (sub === "pin" && request.method === "POST") {
      const form = await request.formData().catch(() => null);
      const pin = String(form?.get("pin") ?? "");
      if (await verifyPin(pin, meta.pin)) {
        const value = await pinCookieValue(env.PIN_SECRET, meta);
        const maxAge = Math.max(60, Math.floor((Date.parse(meta.expiresAt) - Date.now()) / 1000));
        return new Response(null, {
          status: 303,
          headers: {
            Location: `/${slug}`,
            "Set-Cookie": `${pinCookieName(meta.id)}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`,
          },
        });
      }
      return new Response(pinPage(meta.lang, true, slug), { status: 401, headers: htmlHeaders() });
    }
    if (!(await hasPinAccess(request, env, meta))) {
      return new Response(pinPage(meta.lang, false, slug), { status: 401, headers: htmlHeaders() });
    }
  }
  if (sub) return notFound();
  // ?lang=en → la pagina in quella lingua, se l'invito la prevede; altrimenti la principale.
  const lang = new URL(request.url).searchParams.get("lang");
  const localized = lang && /^(it|en|es|fr|de|pt|nl|ar)$/.test(lang) ? await env.SITES.get(`sites/${meta.id}/index.${lang}.html`) : null;
  const page = localized ?? (await env.SITES.get(`sites/${meta.id}/index.html`));
  return page ? new Response(page.body, { headers: htmlHeaders({ "Content-Language": localized ? lang! : meta.lang }) }) : notFound();
}

async function serveMedia(request: Request, env: Env, id: string, file: string): Promise<Response> {
  const meta = await readJson<SiteMeta>(env, `sites/${id}/meta.json`);
  if (!meta || meta.suspended || isExpired(meta)) return notFound();
  if (!(await hasPinAccess(request, env, meta))) return notFound();
  const res = await serveObject(env, `sites/${id}/media/${file}`, { type: "image/webp" });
  if (res.ok) res.headers.set("Cache-Control", meta.pin ? "private, max-age=86400" : "public, max-age=86400");
  return res;
}

/** Tutto ciò che non è un invito va alla piattaforma (sito, area clienti, backoffice). */
async function proxy(request: Request, env: Env): Promise<Response> {
  if (!env.ORIGIN) return notFound();
  const url = new URL(request.url);
  const target = new URL(url.pathname + url.search, env.ORIGIN);
  const headers = new Headers(request.headers);
  headers.set("X-Forwarded-Host", url.host);
  headers.set("X-Forwarded-Proto", url.protocol.replace(":", ""));
  try {
    return await fetch(target.toString(), {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      redirect: "manual",
    });
  } catch {
    // La piattaforma è giù: gli inviti funzionano comunque, il resto del sito no.
    return new Response("Il sito non è raggiungibile in questo momento. Gli inviti pubblicati restano online.", {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "60" },
    });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean);

    if (parts[0] === "_internal") return handleInternal(request, env, url);
    if (url.pathname === "/_health") return new Response("ok", { headers: { "Cache-Control": "no-store" } });

    if (parts[0] === "t" && (request.method === "GET" || request.method === "HEAD")) {
      const path = parts.slice(1).join("/");
      if (!ASSET_PATH.test(path) || path.includes("..")) return notFound();
      return serveObject(env, `templates/${path}`, { immutable: true });
    }
    if (parts[0] === "m" && parts.length === 3 && request.method === "GET") {
      if (!UUID.test(parts[1]) || !MEDIA_FILE.test(parts[2])) return notFound();
      return serveMedia(request, env, parts[1], parts[2]);
    }
    // Risposte degli ospiti: POST /r/<invito>
    if (parts[0] === "r" && parts.length === 2 && UUID.test(parts[1])) {
      if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
      const meta = await readJson<SiteMeta>(env, `sites/${parts[1]}/meta.json`);
      if (!meta || meta.suspended || isExpired(meta)) return notFound();
      return handleRsvp(request, env, meta, await hasPinAccess(request, env, meta));
    }
    if (parts[0] === "a" && parts[1] === "music" && parts.length === 3 && request.method === "GET") {
      if (!MUSIC_FILE.test(parts[2])) return notFound();
      return serveObject(env, `music/${parts[2]}`, { type: "audio/mpeg", immutable: true });
    }

    // /<link> e /<link>/pin: inviti. Il resto alla piattaforma.
    const slug = parts[0];
    if (slug && SLUG.test(slug) && parts.length <= 2 && (parts.length === 1 || parts[1] === "pin")) {
      return serveInvite(request, env, slug, parts[1] ?? null);
    }
    return proxy(request, env);
  },

  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    await purgeExpired(env);
  },
} satisfies ExportedHandler<Env>;
