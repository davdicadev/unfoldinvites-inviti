// Worker davanti al dominio: serve gli inviti pubblicati da R2 e passa il resto all'app.
//
//   /<slug>            → pagina dell'invito nella lingua principale
//   /<slug>/<lingua>   → le altre lingue (es. /giulia-e-marco/en)
//   /<slug>?i=<codice> → link personale di un nucleo: solo i suoi giorni (guests.js)
//   (con il PIN acceso, chi non ha un link personale scrive prima le 4 cifre: pin.js)
//   /_u/t|p|m/…        → file dei template, foto e brani copiati alla pubblicazione
//   /_r/<invito>       → risposte degli ospiti, salvate su D1 (rsvp.js)
//   tutto il resto     → l'app (service binding APP)
//
// Gli inviti non dipendono dall'app né da Supabase: se l'app è ferma, si aprono lo stesso.
// I file in R2 li scrive l'app alla pubblicazione (web/src/lib/publish).

import { stagingGate } from "./gate.js";
import { countOpen, findGuest, guestDays } from "./guests.js";
import { notifyCouples, remindExpiry } from "./notify.js";
import { checkPin, pinCookie, pinOpen, pinPage } from "./pin.js";
import { handleRsvp, purge, purgeExpired } from "./rsvp.js";

/** Primi segmenti che appartengono all'app, mai a un invito. */
const APP_PREFIXES = new Set(["app", "pro", "admin", "api", "frame", "_next", "t", "dev", "cdn-cgi", "monitoring"]);
const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/;
const LANG = /^[a-z]{2}$/;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const PUBLIC_FILE = /^(t|p|m|b)\/[A-Za-z0-9._/-]+$/;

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

/** JSON dentro <script>: niente "</script>" né separatori di riga che rompono il parser. */
const scriptJson = (data) => JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);

/**
 * La pagina per un nucleo: la variante con i soli giorni a cui è invitato (preparata alla
 * pubblicazione), con i suoi dati per il modulo e il codice nei link delle altre lingue.
 */
async function guestPage(env, base, file, slug, guest, code, pointer) {
  const all = Array.isArray(pointer.days) ? pointer.days : [];
  const mine = all.length ? guestDays(guest, all) : all;
  const variant = mine.length < all.length ? await env.INVITI.get(`${base}${file}.${mine.join("-")}.html`) : null;
  const page = variant ?? (await env.INVITI.get(`${base}${file}.html`));
  if (!page) return null;
  const html = await page.text();
  const data = scriptJson({ code, name: guest.name, max: guest.people - 1 });
  return html
    .replace(new RegExp(`href="(/${slug}(?:/[a-z]{2})?)"`, "g"), `href="$1?i=${code}"`)
    .replace(/<\/body>/, () => `<script type="application/json" id="unfold-guest">${data}</script>\n</body>`);
}

async function serveInvitation(request, env, ctx, slug, lang, search) {
  const pointer = await readJson(env.INVITI, `s/${slug}.json`);
  if (!pointer) return null;
  if (typeof pointer.redirect === "string" && SLUG.test(pointer.redirect)) {
    return redirect(`/${pointer.redirect}${lang ? `/${lang}` : ""}${search}`);
  }
  const languages = Array.isArray(pointer.languages) ? pointer.languages : ["it"];
  const code = new URLSearchParams(search).get("i");
  const guest = code ? await findGuest(code, () => readJson(env.INVITI, `g/${pointer.invitation}.json`)) : null;

  // PIN dell'invito, prima di tutto il resto (anche della pagina di chiusura).
  const lock = await readJson(env.INVITI, `k/${pointer.invitation}.json`);
  const here = `/${slug}${lang ? `/${lang}` : ""}${search}`;
  if (lock?.pin && !guest && !(await pinOpen(request, pointer.invitation, lock))) {
    const pinLang = lang ?? languages[0];
    if (request.method !== "POST") return htmlResponse(pinPage(pinLang), 200);
    if (request.headers.get("Origin") !== new URL(request.url).origin) return htmlResponse(pinPage(pinLang), 403);
    const pin = (await request.formData().catch(() => null))?.get("pin");
    const result = await checkPin(env, request, pointer.invitation, lock, String(pin ?? ""));
    if (result !== "ok") return htmlResponse(pinPage(pinLang, result), result === "limit" ? 429 : 200);
    const res = redirect(here, 303);
    res.headers.set("Set-Cookie", await pinCookie(pointer.invitation, lock));
    return res;
  }
  if (request.method === "POST") return redirect(here, 303);

  const main = languages[0];
  if (lang === main) return redirect(`/${slug}${search}`);
  if (lang && !languages.includes(lang)) return htmlResponse(NOT_FOUND_PAGE, 404);

  const base = `i/${pointer.invitation}/${pointer.version}/`;
  // Dopo la scadenza (12 mesi dall'evento) resta solo la pagina di chiusura.
  if (pointer.expiresAt && Date.parse(pointer.expiresAt) <= Date.now()) {
    const closing = await env.INVITI.get(`${base}closing.html`);
    return closing ? htmlResponse(closing.body, 410) : htmlResponse(NOT_FOUND_PAGE, 410);
  }
  const file = lang ? lang : "index";
  const body = guest ? await guestPage(env, base, file, slug, guest, code, pointer) : (await env.INVITI.get(`${base}${file}.html`))?.body;
  if (!body) return null;
  if (request.method === "GET" && request.headers.get("Sec-Fetch-Dest") === "document") {
    const counting = countOpen(env, pointer.invitation, guest?.id, guest ? guest.deleteAfter : pointer.expiresAt?.slice(0, 10));
    if (ctx?.waitUntil) ctx.waitUntil(counting);
    else await counting;
  }
  return htmlResponse(body, 200, !!env.TURNSTILE_SECRET);
}

export async function handle(request, env, ctx) {
  // Solo staging: prima di tutto la password di chi prova.
  if (env.STAGING_GATE) {
    const closed = await stagingGate(request, env, { html: htmlResponse, redirect });
    if (closed) return closed;
  }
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
    return handleRsvp(request, env, id, () => readJson(env.INVITI, `r/${id}.json`), () => readJson(env.INVITI, `g/${id}.json`));
  }

  const pinForm = request.method === "POST" && (request.headers.get("Content-Type") ?? "").startsWith("application/x-www-form-urlencoded") && Number(request.headers.get("Content-Length") ?? 0) < 1024;
  const maybeInvite = (readOnly || pinForm) && parts.length >= 1 && parts.length <= 2 && !APP_PREFIXES.has(first) && SLUG.test(first) && (parts.length === 1 || LANG.test(parts[1]));
  if (maybeInvite) {
    if (url.pathname.endsWith("/")) return redirect(`/${parts.join("/")}${url.search}`);
    const res = await serveInvitation(request, env, ctx, first, parts[1] ?? null, url.search);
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
  /** Ogni notte cancella risposte e inviti scaduti e ricorda le scadenze vicine; di giorno, ogni ora, avvisa gli sposi (wrangler.jsonc, triggers). */
  scheduled: (event, env) => {
    const now = new Date(event.scheduledTime);
    if (event.cron === "7 7-19 * * *") return notifyCouples(env, (id) => readJson(env.INVITI, `n/${id}.json`), now);
    const read = (key) => readJson(env.INVITI, key);
    // Tre lavori separati: se uno si ferma, gli altri vanno avanti.
    return Promise.allSettled([purge(env, (id) => read(`r/${id}.json`), now), purgeExpired(env, read, now), remindExpiry(env, read, now)]).then((all) => {
      const bad = all.find((r) => r.status === "rejected");
      if (bad) throw bad.reason;
    });
  },
};
