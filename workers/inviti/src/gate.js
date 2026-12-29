// Ingresso dello staging: una password unica per chi prova, al posto di Cloudflare Access.
// Attivo solo dove c'è la variabile STAGING_GATE (wrangler.jsonc dello staging), mai in produzione.
// La password è il segreto STAGING_PASSWORD (ambiente GitHub "staging"). Se manca, resta chiuso.
// Il cookie contiene una scadenza firmata con la password: cambiandola, tutti devono rientrare.

import { sha256 } from "./guests.js";

export const GATE_PATH = "/_staging";
export const GATE_TRIES = 10; // password sbagliate all'ora per indirizzo
export const GATE_TRIES_ALL = 300; // e in tutto
const COOKIE = "__Host-unfold_staging";
const DAY = 86_400;
const REMEMBER = 30 * DAY; // "Ricorda questo dispositivo"
const SESSION = DAY / 2; // senza: fino alla chiusura del browser, comunque al massimo 12 ore

async function sign(password, text) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(text));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function isOpen(request, password, now) {
  const value = (request.headers.get("Cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [, until, mac] = value?.match(/^(\d{10})\.([0-9a-f]{64})$/) ?? [];
  // Si confrontano le impronte: il tempo del confronto non dice niente sulla firma.
  return !!mac && Number(until) > now && (await sha256(mac)) === (await sha256(await sign(password, `staging:${until}`)));
}

/** Dove tornare dopo l'ingresso: solo un percorso di questo sito. */
function safeNext(next, origin) {
  try {
    const to = new URL(next, origin);
    if (to.origin === origin && to.pathname !== GATE_PATH) return to.pathname.replace(/^\/{2,}/, "/") + to.search;
  } catch {
    // indirizzo non valido: si va all'inizio
  }
  return "/app";
}

/** Vero se i tentativi sono finiti. Si conta prima di controllare, così mandarne tanti insieme non aggira il limite. */
async function count(env, request) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  const addr = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
  const hour = Math.floor(Date.now() / 3_600_000);
  const keys = [];
  const back = () => Promise.all(keys.map((k) => env.RSVP.prepare("UPDATE rsvp_rate SET count = count - 1 WHERE key = ?").bind(k).run()));
  for (const [who, max] of [[addr, GATE_TRIES], ["tutti", GATE_TRIES_ALL]]) {
    const key = await sha256(`${env.RATE_SECRET ?? ""}:staging:${hour}:${who}`);
    const row = await env.RSVP.prepare("INSERT INTO rsvp_rate (key, count, hour) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count").bind(key, hour).first();
    keys.push(key);
    if (row.count > max) return { over: true, back };
  }
  return { over: false, back };
}

/** Risposta dell'ingresso, oppure null se la persona è già dentro. */
export async function stagingGate(request, env, { html, redirect }) {
  const password = env.STAGING_PASSWORD;
  if (!password) return html(gatePage("/app", "closed"), 503);
  const url = new URL(request.url);
  const now = Math.floor(Date.now() / 1000);

  if (url.pathname === GATE_PATH && request.method === "POST") {
    if (request.headers.get("Origin") !== url.origin || Number(request.headers.get("Content-Length") ?? 0) > 8192) return html(gatePage("/app", "wrong"), 403);
    const form = await request.formData().catch(() => null);
    const next = safeNext(String(form?.get("next") ?? ""), url.origin);
    const tries = await count(env, request);
    if (tries.over) return html(gatePage(next, "limit"), 429);
    if ((await sha256(String(form?.get("password") ?? ""))) !== (await sha256(password))) return html(gatePage(next, "wrong"), 401);
    await tries.back();
    const remember = form.get("remember") === "1";
    const until = now + (remember ? REMEMBER : SESSION);
    const res = redirect(next, 303);
    res.headers.set("Set-Cookie", `${COOKIE}=${until}.${await sign(password, `staging:${until}`)}; Path=/; ${remember ? `Max-Age=${REMEMBER}; ` : ""}HttpOnly; Secure; SameSite=Lax`);
    return res;
  }
  if (await isOpen(request, password, now)) return url.pathname === GATE_PATH ? redirect("/app", 303) : null;
  return html(gatePage(request.method === "GET" ? safeNext(url.pathname + url.search, url.origin) : "/app"), 401);
}

const PROBLEM = {
  wrong: "La password non è giusta. Riprovate.",
  limit: "Troppi tentativi. Riprovate tra un'ora.",
  closed: "L'ingresso non è ancora configurato.",
};
const attr = (s) => s.replace(/[&"<>]/g, (c) => `&#${c.charCodeAt(0)};`);

export function gatePage(next, problem = null) {
  const err = problem ? `<p class="err" id="err" role="alert">${PROBLEM[problem]}</p>` : "";
  const form = `<form method="post" action="${GATE_PATH}"><input type="hidden" name="next" value="${attr(next)}"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required autofocus${problem ? ' aria-invalid="true" aria-describedby="err"' : ""}>${err}<label class="remember"><input type="checkbox" name="remember" value="1"> Ricorda questo dispositivo</label><button>Entra</button></form>`;
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Area di prova · Unfold</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAF7F2;color:#2A2622;font:16px/1.6 Montserrat,system-ui,sans-serif}main{width:100%;max-width:400px;padding:24px;text-align:center}svg{color:#4F6B5A}h1{font:400 32px/1.2 "Playfair Display",Georgia,serif;color:#2F4237;margin:12px 0 8px}p{margin:0 0 24px;color:#4A443E}form{text-align:left}label{display:block;font-size:14px;font-weight:600;margin:0 0 6px 20px}input[type=password]{width:100%;min-height:54px;padding:0 20px;border:1px solid #D8D0C5;border-radius:999px;background:#fff;color:#2A2622;font:16px Montserrat,system-ui,sans-serif}.remember{display:flex;align-items:center;gap:12px;min-height:44px;margin:12px 0 12px 20px;font-weight:500;cursor:pointer}.remember input{width:22px;height:22px;margin:0;accent-color:#4F6B5A}button{width:100%;min-height:54px;border:0;border-radius:999px;background:#4F6B5A;color:#fff;font:600 16px Montserrat,system-ui,sans-serif;cursor:pointer}button:hover{background:#3E5547}:focus-visible{outline:3px solid #2F4237;outline-offset:3px}.err{margin:10px 0 0 20px;color:#A3402F;font-size:14px}@media(min-width:768px){main{max-width:480px;padding:48px;background:#fff;border:1px solid #EDE8E1;border-radius:28px}}</style></head><body><main><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18v13H3zM3 6l9 7 9-7"/></svg><h1>Area di prova</h1><p>Questa versione di Unfold è riservata a chi la sta provando.</p>${problem === "closed" ? err : form}</main></body></html>`;
}
