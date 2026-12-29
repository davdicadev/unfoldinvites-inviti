import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "./index.js";
import { GATE_TRIES } from "./gate.js";
import { fakeD1 } from "../test/d1.js";

const SITE = "https://staging.unfoldinvites.com";
const PW = "una-password-di-prova";
function env(extra = {}) {
  const app = [];
  return { app, STAGING_GATE: "1", STAGING_PASSWORD: PW, RATE_SECRET: "x", RSVP: fakeD1(), INVITI: { get: async () => null }, APP: { fetch: async (r) => (app.push(new URL(r.url).pathname), new Response("app")) }, ...extra };
}
const get = (e, path, cookie) => handle(new Request(SITE + path, { headers: cookie ? { Cookie: cookie } : {} }), e);
const enter = (e, fields, headers = {}) => handle(new Request(`${SITE}/_staging`, { method: "POST", headers: { Origin: SITE, "CF-Connecting-IP": "1.2.3.4", ...headers }, body: new URLSearchParams(fields) }), e);
const cookieOf = (res) => res.headers.get("Set-Cookie")?.split(";")[0];

test("senza password non passa niente: app, inviti, file, risposte, API", async () => {
  const e = env();
  for (const p of ["/", "/app", "/giulia-e-marco", "/_u/t/a.css", "/_r/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "/api/x", "/_next/static/a.js"]) assert.equal((await get(e, p)).status, 401, p);
  assert.equal((await handle(new Request(`${SITE}/app`, { method: "POST", body: "x" }), e)).status, 401);
  assert.deepEqual(e.app, []);
});

test("password giusta: si torna alla pagina chiesta, con o senza ricordare il dispositivo", async () => {
  const e = env();
  assert.match(await (await get(e, "/giulia?i=ab&x=\"")).text(), /name="next" value="\/giulia\?i=ab&#38;x=%22"/);
  const once = await enter(e, { password: PW, next: "/pro?a=1" });
  assert.deepEqual([once.status, once.headers.get("Location")], [303, "/pro?a=1"]);
  assert.doesNotMatch(once.headers.get("Set-Cookie"), /Max-Age/);
  assert.match(once.headers.get("Set-Cookie"), /HttpOnly; Secure; SameSite=Lax/);
  const kept = await enter(e, { password: PW, next: "/app", remember: "1" });
  assert.match(kept.headers.get("Set-Cookie"), /Max-Age=2592000/);
  for (const r of [once, kept]) assert.equal((await get(e, "/app", cookieOf(r))).status, 200);
});

test("cookie inventato, scaduto, allungato o di una password vecchia: chiuso", async () => {
  const e = env();
  const good = cookieOf(await enter(e, { password: PW, next: "/app" }));
  const [name, value] = good.split("=");
  const [until, mac] = value.split(".");
  assert.equal((await get(e, "/app", `${name}=${Number(until) + 9999}.${mac}`)).status, 401);
  assert.equal((await get(e, "/app", `${name}=9999999999.${"0".repeat(64)}`)).status, 401);
  assert.equal((await get({ ...e, STAGING_PASSWORD: "un-altra-password" }, "/app", good)).status, 401);
  const real = Date.now;
  try {
    Date.now = () => real() + 13 * 3_600_000;
    assert.equal((await get(e, "/app", good)).status, 401);
  } finally {
    Date.now = real;
  }
});

test("password sbagliata, troppi tentativi, altra origine, ritorno solo su questo sito", async () => {
  const e = env();
  for (const next of ["https://altro.it/x", "//altro.it", "/\\altro.it", "javascript:1"]) assert.equal((await enter(e, { password: PW, next })).headers.get("Location"), "/app", next);
  assert.doesNotMatch((await enter(e, { password: PW, next: "/.//altro.it" })).headers.get("Location"), /^\/\//);
  assert.equal((await enter(e, { password: PW }, { Origin: "https://altro.it" })).status, 403);
  for (let i = 0; i < GATE_TRIES; i++) assert.equal((await enter(e, { password: "no" })).status, 401);
  assert.equal((await enter(e, { password: PW })).status, 429);
  assert.equal((await enter(e, { password: PW }, { "CF-Connecting-IP": "5.6.7.8" })).status, 303);
});

test("segreto mancante: resta chiuso; senza STAGING_GATE (produzione) l'ingresso non c'è", async () => {
  assert.equal((await get(env({ STAGING_PASSWORD: undefined }), "/app")).status, 503);
  assert.equal((await get(env({ STAGING_GATE: undefined }), "/app")).status, 200);
});
