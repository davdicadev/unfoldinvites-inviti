// Worker davanti al dominio: serve gli inviti pubblicati da R2 e passa il resto all'app.
//
//   /<slug>            → pagina dell'invito nella lingua principale
//   /<slug>/<lingua>   → le altre lingue (es. /giulia-e-marco/en)
//   /_u/t|p|m/…        → file dei template, foto e brani copiati alla pubblicazione
//   /_r/<invito>       → risposte degli ospiti, salvate su D1 (rsvp.js)
//   tutto il resto     → l'app (service binding APP)
//
// Gli inviti non dipendono dall'app né da Supabase: se l'app è ferma, si aprono lo stesso.
// I file in R2 li scrive l'app alla pubblicazione (web/src/lib/publish).

import { handleRsvp, purge } from "./rsvp.js";

/** Primi segmenti che appartengono all'app, mai a un invito. */
const APP_PREFIXES = new Set(["app", "pro", "admin", "api", "frame", "_next", "t", "dev", "cdn-cgi", "monitoring"]);
const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/;
const LANG = /^[a-z]{2}$/;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const PUBLIC_FILE = /^(t|p|m)\/[A-Za-z0-9._/-]+$/;

/** Turnstile (controllo anti-robot dell'RSVP) solo dove è attivo. */
const TURNSTILE = "https://challenges.cloudflare.com";
const inviteCsp = (turnstile) => [
  "default-src 'self'",
  `script-src 'self'${turnstile ? ` ${TURNSTILE}` : ""}`,
  `frame-src ${turnstile ? TURNSTILE : "'none'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Robots-Tag": "noindex, nofollow",
};

function htmlResponse(body, status = 200, turnstile = false) {
  return new Response(body, {
    status,
    headers: {
      ...SECURITY,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": inviteCsp(turnstile),
      "X-Frame-Options": "DENY",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
      // Si ricontrolla a ogni apertura: dopo "Ripubblica" gli ospiti vedono subito la versione nuova.
      "Cache-Control": "no-cache",
    },
  });
}

function redirect(location, status = 301) {
  return new Response(null, { status, headers: { ...SECURITY, Location: location, "Cache-Control": "no-cache" } });
}

const NOT_FOUND_PAGE = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Invito non trovato · Unfold</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAF7F2;color:#2A2622;font:16px/1.6 Montserrat,system-ui,sans-serif;text-align:center;padding:24px}h1{font:400 30px/1.2 "Playfair Display",Georgia,serif;color:#2F4237;margin:0 0 8px}</style></head><body><main><h1>Invito non trovato</h1><p>Controllate il link che avete ricevuto.<br>Invitation not found: please check your link.</p></main></body></html>`;

async function readJson(bucket, key) {
  const obj = await bucket.get(key);
  if (!obj) return null;
  try {
    return await obj.json();
  } catch {
    return null;
  }
}

async function servePublicFile(request, env, key) {
  if (!PUBLIC_FILE.test(key) || key.includes("..") || key.endsWith("/.complete")) return null;
  const obj = await env.INVITI.get(key, { onlyIf: request.headers });
  if (!obj) return null;
  const headers = new Headers(SECURITY);
  obj.writeHttpMetadata(headers);
  headers.set("ETag", obj.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  if (!("body" in obj) || !obj.body) return new Response(null, { status: 304, headers });
  return new Response(request.method === "HEAD" ? null : obj.body, { headers });
}

async function serveInvitation(env, slug, lang, search) {
  const pointer = await readJson(env.INVITI, `s/${slug}.json`);
  if (!pointer) return null;
  if (typeof pointer.redirect === "string" && SLUG.test(pointer.redirect)) {
    return redirect(`/${pointer.redirect}${lang ? `/${lang}` : ""}${search}`);
  }
  const languages = Array.isArray(pointer.languages) ? pointer.languages : ["it"];
  const main = languages[0];
  if (lang === main) return redirect(`/${slug}${search}`);
  if (lang && !languages.includes(lang)) return htmlResponse(NOT_FOUND_PAGE, 404);

  const base = `i/${pointer.invitation}/${pointer.version}/`;
  // Dopo la scadenza (12 mesi dall'evento) resta solo la pagina di chiusura.
  if (pointer.expiresAt && Date.parse(pointer.expiresAt) <= Date.now()) {
    const closing = await env.INVITI.get(`${base}closing.html`);
    return closing ? htmlResponse(closing.body, 410) : htmlResponse(NOT_FOUND_PAGE, 410);
  }
  const page = await env.INVITI.get(`${base}${lang ? lang : "index"}.html`);
  return page ? htmlResponse(page.body, 200, !!env.TURNSTILE_SECRET) : null;
}

export async function handle(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const first = parts[0] ?? "";
  const readOnly = request.method === "GET" || request.method === "HEAD";

  if (first === "_u") {
    if (!readOnly) return new Response("Metodo non consentito", { status: 405, headers: SECURITY });
    const file = await servePublicFile(request, env, parts.slice(1).join("/"));
    return file ?? new Response("Non trovato", { status: 404, headers: { ...SECURITY, "Cache-Control": "no-store" } });
  }

  if (first === "_r") {
    const id = parts.length === 2 && UUID.test(parts[1]) ? parts[1] : null;
    if (!id) return Response.json({ error: "closed" }, { status: 404, headers: { ...SECURITY, "Cache-Control": "no-store" } });
    return handleRsvp(request, env, id, () => readJson(env.INVITI, `r/${id}.json`));
  }

  const maybeInvite = readOnly && parts.length >= 1 && parts.length <= 2 && !APP_PREFIXES.has(first) && SLUG.test(first) && (parts.length === 1 || LANG.test(parts[1]));
  if (maybeInvite) {
    if (url.pathname.endsWith("/")) return redirect(`/${parts.join("/")}${url.search}`);
    const res = await serveInvitation(env, first, parts[1] ?? null, url.search);
    if (res) return res;
    // Né invito né pagina dell'app con quel nome: la pagina "Invito non trovato".
    if (parts.length === 2) return htmlResponse(NOT_FOUND_PAGE, 404);
  }

  return env.APP.fetch(forwarded(request, url));
}

/**
 * Richiesta per l'app, con l'host vero in x-forwarded-host: Next lo confronta con Origin per
 * accettare le Server Actions, e dietro un service binding l'host potrebbe non essere quello
 * della pagina. Il valore lo decide il Worker, mai il browser.
 */
function forwarded(request, url) {
  const headers = new Headers(request.headers);
  headers.set("x-forwarded-host", url.host);
  headers.set("x-forwarded-proto", url.protocol.replace(":", ""));
  return new Request(request, { headers });
}

export default {
  fetch: handle,
  /** Ogni notte: cancella le risposte scadute (wrangler.jsonc, triggers). */
  scheduled: (event, env) => purge(env, (id) => readJson(env.INVITI, `r/${id}.json`), new Date(event.scheduledTime)),
};
