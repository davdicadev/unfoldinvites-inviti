import { notifyCouples, remindExpiry } from "./notify.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { handle } from "./index.js";
import { sha256 } from "./guests.js";
import { checkPin } from "./pin.js";
import { purge, purgeExpired, RATE_LIMIT, today } from "./rsvp.js";
import { fakeD1 } from "../test/d1.js";

const INV = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const URL_ = `https://unfoldinvites.com/_r/${INV}`;
const plus = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const CFG = { enabled: true, days: ["d1", "d2"], deadline: plus(30), maxCompanions: 3, lastDay: plus(60), deleteAfter: plus(150), timeZone: "Europe/Rome" };
const OK = { name: "Zia Paola", days: { d1: true, d2: false }, companions: 1, children: 2, vegetarians: 1, allergies: "", allergiesConsent: false, notes: "Evviva", lang: "it" };

function setup(cfg = CFG, extra = {}) {
  const files = { [`r/${INV}.json`]: cfg };
  const env = {
    RSVP: fakeD1(),
    RATE_SECRET: "segreto",
    INVITI: { get: async (k) => (files[k] ? { json: async () => files[k] } : null) },
    APP: { fetch: async () => assert.fail("l'RSVP non deve passare dall'app") },
    ...extra,
  };
  const send = async (body, { ip = "1.2.3.4", headers = {}, method = "POST", url = URL_ } = {}) => {
    const res = await handle(new Request(url, { method, headers: { Origin: "https://unfoldinvites.com", "Content-Type": "application/json", "CF-Connecting-IP": ip, ...headers }, body: method === "POST" ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined }), env);
    return { status: res.status, ...(await res.json()) };
  };
  return { env, files, send, rows: () => env.RSVP.rows("SELECT * FROM rsvp_responses ORDER BY created_at") };
}

test("salva la risposta, con il codice di modifica solo come hash", async () => {
  const { send, rows, env } = setup();
  const r = await send(OK);
  assert.equal(r.status, 201);
  assert.match(r.token, /^[0-9a-f]{64}$/);
  const [row] = rows();
  assert.deepEqual([row.name, row.days, row.attending, row.companions, row.children, row.vegetarians, row.notes, row.late, row.guest_id], ["Zia Paola", '{"before":true,"main":false}', 1, 1, 2, 1, "Evviva", 0, null]);
  assert.equal(row.delete_after, CFG.deleteAfter);
  assert.ok(!JSON.stringify(row).includes(r.token));
  assert.ok(!JSON.stringify(env.RSVP.rows("SELECT * FROM rsvp_rate")).includes("1.2.3.4"), "mai l'IP");
});

test("correzione dallo stesso telefono; con un codice sbagliato no", async () => {
  const { send, rows } = setup();
  const r = await send(OK);
  assert.equal((await send({ ...OK, days: { d1: false, d2: false }, editId: r.id, editToken: r.token })).status, 200);
  assert.equal(rows().length, 1);
  assert.deepEqual([rows()[0].attending, rows()[0].companions, rows()[0].children, rows()[0].vegetarians], [0, 0, 0, 0], "chi non viene non porta nessuno");
  const bad = await send({ ...OK, name: "Altro", editId: r.id, editToken: "0".repeat(64) });
  assert.deepEqual([bad.status, bad.error], [403, "edit"]);
  assert.equal(rows()[0].name, "Zia Paola");
});

test("Essential: solo nome, presenza e persone; i campi del Complete si scartano anche se arrivano", async () => {
  const { send, rows } = setup({ ...CFG, mode: "simple", days: ["d1"], maxCompanions: 9 });
  const forged = { ...OK, days: { d1: true }, companions: 9, children: 3, vegetarians: 2, allergies: "noci", allergiesConsent: true, notes: "ciao", guest: "abcdefghijkmnpqr" };
  const r = await send(forged);
  assert.equal(r.status, 201);
  const [row] = rows();
  assert.deepEqual([row.name, row.attending, row.companions, row.children, row.vegetarians, row.allergies, row.notes, row.guest_id], ["Zia Paola", 1, 9, 0, 0, null, null, null]);
  assert.equal((await send({ ...forged, companions: 10 })).error, "companions", "al massimo 10 persone");
  assert.equal((await send({ ...forged, days: { d1: false }, editId: r.id, editToken: r.token })).status, 200);
  assert.deepEqual([rows().length, rows()[0].attending, rows()[0].companions], [1, 0, 0]);
});

test("risposte non valide", async () => {
  const { send, rows } = setup();
  for (const [change, error] of [
    [{ name: " a " }, "name"], [{ name: 5 }, "name"],
    [{ days: { d1: true } }, "days"], [{ days: { d1: true, d2: "sì" } }, "days"], [{ days: { d1: true, d2: true, d9: true } }, "days"], [{ days: null }, "days"],
    [{ companions: 2, children: 2 }, "companions"], [{ companions: -1 }, "companions"], [{ children: 1.5 }, "companions"], [{ children: "2" }, "companions"], [{ vegetarians: 5 }, "companions"],
    [{ allergies: "noci" }, "consent"], [{ allergies: "noci", allergiesConsent: "true" }, "consent"],
  ]) {
    const r = await send({ ...OK, ...change });
    assert.deepEqual([r.status, r.error], [422, error], JSON.stringify(change));
  }
  assert.equal((await send("{")).status, 400);
  assert.equal((await send("null")).status, 400);
  assert.equal((await send({ ...OK, notes: "x".repeat(9000) })).status, 413);
  assert.equal(rows().length, 0);
  assert.equal((await send({ ...OK, allergies: "noci", allergiesConsent: true })).status, 201);
  assert.equal(rows()[0].allergies, "noci");
});

test("solo dalla pagina dell'invito, solo POST, solo inviti con RSVP attivo", async () => {
  const { send, files } = setup();
  assert.equal((await send(OK, { headers: { Origin: "https://altro.it" } })).status, 403);
  assert.equal((await send(OK, { headers: { "Content-Type": "text/plain" } })).status, 415);
  assert.equal((await send(null, { method: "GET" })).status, 405);
  assert.equal((await send(OK, { url: "https://unfoldinvites.com/_r/altro" })).status, 404);
  files[`r/${INV}.json`] = { enabled: false };
  assert.deepEqual([(await send(OK)).status, (await send(OK)).error], [404, "closed"]);
});

test("dopo la scadenza: accettata e segnata in ritardo; dopo la festa: chiusa", async () => {
  const late = setup({ ...CFG, deadline: plus(-2) });
  assert.equal((await late.send(OK)).late, true);
  assert.equal(late.rows()[0].late, 1);
  const over = setup({ ...CFG, lastDay: plus(-2) });
  assert.deepEqual([(await over.send(OK)).status, over.rows().length], [410, 0]);
  assert.equal(today("Europe/Rome", new Date("2027-06-12T22:30:00Z")), "2027-06-13");
  assert.equal(today("Non/Esiste", new Date("2027-06-12T22:30:00Z")), "2027-06-13");
});

test("limite di invii per indirizzo", async () => {
  const { send } = setup();
  for (let i = 0; i < RATE_LIMIT; i++) assert.equal((await send(OK)).status, 201);
  assert.deepEqual([(await send(OK)).status, (await send(OK)).error], [429, "rate"]);
  assert.equal((await send(OK, { ip: "5.6.7.8" })).status, 201);
});

test("Turnstile: con la chiave serve un gettone valido", async () => {
  const seen = [];
  const { send, rows } = setup(CFG, {
    TURNSTILE_SECRET: "chiave",
    fetch: async (_url, { body }) => (seen.push(body.get("response")), Response.json({ success: body.get("response") === "buono" })),
  });
  assert.deepEqual([(await send(OK)).status, (await send(OK)).error], [403, "captcha"]);
  assert.equal((await send({ ...OK, turnstile: "falso" })).status, 403);
  // Risposta cancellata: "edit" senza consumare il gettone
  assert.equal((await send({ ...OK, turnstile: "buono", editId: "0".repeat(32), editToken: "0".repeat(64) })).error, "edit");
  assert.deepEqual(seen, ["falso"]);
  assert.equal((await send({ ...OK, turnstile: "buono" })).status, 201);
  assert.equal(rows().length, 1);
});

test("pulizia notturna: 90 giorni dopo la festa, salvo festa rimandata", async () => {
  const { send, env, files, rows } = setup();
  await send(OK);
  const run = async (date) => worker.scheduled({ scheduledTime: Date.parse(`${date}T03:00:00Z`) }, env);
  await run(CFG.deleteAfter);
  assert.equal(rows().length, 1);
  files[`r/${INV}.json`] = { ...CFG, deleteAfter: plus(300) };
  await run(plus(200));
  assert.equal(rows()[0].delete_after, plus(300));
  await run(plus(301));
  assert.equal(rows().length, 0);
  assert.equal(env.RSVP.rows("SELECT * FROM rsvp_rate").length, 0);
});

const CODE = "abcdefghijklmnop";
const GUEST = { id: "11111111-1111-4111-8111-111111111111", name: "Famiglia Ferri", people: 6, days: ["main"] };
const list = async () => ({ deleteAfter: CFG.deleteAfter, guests: { [await sha256(CODE)]: GUEST } });

test("link personale: solo i giorni e le persone del nucleo, una sola risposta da qualunque telefono", async () => {
  const { send, files, rows } = setup();
  files[`g/${INV}.json`] = await list();
  const mine = { ...OK, guest: CODE, days: { d2: true }, companions: 3, children: 2 };
  assert.equal((await send({ ...mine, days: { d1: true, d2: true } })).error, "days");
  assert.equal((await send({ ...mine, children: 3 })).error, "companions");
  assert.equal((await send(mine)).status, 201);
  assert.equal((await send({ ...mine, days: { d2: false } }, { ip: "9.9.9.9" })).status, 200);
  assert.equal(rows().length, 1);
  assert.deepEqual([rows()[0].guest_id, rows()[0].days], [GUEST.id, '{"main":false}']);
  assert.deepEqual([(await send({ ...mine, guest: "zzzzzzzzzzzzzzzz" })).status, (await send({ ...mine, guest: 5 })).status], [403, 403]);
  assert.equal(rows().length, 1);
});

test("i giorni restano giusti quando la festa passa da uno a più giorni", async () => {
  const { send, files, rows } = setup({ ...CFG, days: ["d1"] });
  await send({ ...OK, days: { d1: true } });
  files[`r/${INV}.json`] = { ...CFG, days: ["d1", "d2", "d3"] };
  await send({ ...OK, days: { d1: false, d2: true, d3: false } });
  assert.deepEqual(rows().map((r) => JSON.parse(r.days)), [{ main: true }, { before: false, main: true, after: false }]);
});

test("pagina personale: variante dei suoi giorni, dati protetti, codice nei link e aperture contate", async () => {
  const { env, files } = setup();
  const html = (t) => ({ text: async () => t, body: t });
  files["s/giulia-e-marco.json"] = { invitation: INV, version: "v1", languages: ["it", "en"], days: ["d1", "d2"], expiresAt: "2099-01-01T00:00:00Z" };
  files[`g/${INV}.json`] = { deleteAfter: CFG.deleteAfter, guests: { [await sha256(CODE)]: { ...GUEST, name: "</script><b>" } } };
  const pages = { [`i/${INV}/v1/index.html`]: '<body>tutti<a href="/giulia-e-marco/en">EN</a></body>', [`i/${INV}/v1/index.d2.html`]: '<body>solo d2<a href="/giulia-e-marco/en">EN</a></body>' };
  const json = env.INVITI.get;
  env.INVITI.get = async (k) => (pages[k] ? html(pages[k]) : json(k));
  const open = async (q, headers = { "Sec-Fetch-Dest": "document" }) => (await handle(new Request(`https://unfoldinvites.com/giulia-e-marco${q}`, { headers }), env)).text();
  const page = await open(`?i=${CODE}`);
  assert.match(page, /solo d2/);
  assert.match(page, new RegExp(`href="/giulia-e-marco/en\\?i=${CODE}"`));
  assert.ok(!page.includes("</script><b>"));
  const data = JSON.parse(page.match(/id="unfold-guest">(.*?)<\/script>/)[1]);
  assert.deepEqual(data, { code: CODE, name: "</script><b>", max: 5 });
  assert.match(await open("?i=zzzzzzzzzzzzzzzz"), /tutti/);
  await open("", {});
  assert.deepEqual(env.RSVP.rows("SELECT guest_id, count FROM invite_opens ORDER BY guest_id").map((r) => ({ ...r })), [{ guest_id: "", count: 1 }, { guest_id: GUEST.id, count: 1 }]);
  await worker.scheduled({ scheduledTime: Date.parse(`${plus(151)}T03:00:00Z`) }, env);
  assert.equal(env.RSVP.rows("SELECT * FROM invite_opens WHERE guest_id != ''").length, 0);
});

test("PIN dell'invito: pagina, tentativi limitati, cookie che non si può indovinare; i link personali passano", async () => {
  const { env, files } = setup();
  const html = (t) => ({ text: async () => t, body: t });
  files["s/giulia-e-marco.json"] = { invitation: INV, version: "v1", languages: ["it", "en"], days: ["d1", "d2"], expiresAt: "2099-01-01T00:00:00Z" };
  files[`k/${INV}.json`] = { pin: await sha256("casuale:4821"), key: "casuale" };
  files[`g/${INV}.json`] = await list();
  const json = env.INVITI.get;
  env.INVITI.get = async (k) => (/^i\//.test(k) && !k.includes(".d") ? html("<body>INVITO</body>") : json(k));
  const go = async (path, { pin, cookie = "", ip = "1.1.1.1", origin = "https://unfoldinvites.com" } = {}) => {
    const init = pin === undefined ? {} : { method: "POST", body: new URLSearchParams({ pin }), headers: { Origin: origin } };
    const res = await handle(new Request(`https://unfoldinvites.com${path}`, { ...init, headers: { ...init.headers, ...(cookie && { Cookie: cookie }), "CF-Connecting-IP": ip } }), env);
    return { status: res.status, cookie: res.headers.get("Set-Cookie"), location: res.headers.get("Location"), text: await res.text() };
  };
  assert.match((await go("/giulia-e-marco")).text, /Un invito privato/);
  assert.match((await go("/giulia-e-marco/en")).text, /A private invitation/);
  assert.match((await go(`/giulia-e-marco?i=${CODE}`)).text, /INVITO/);
  assert.equal((await go("/giulia-e-marco", { pin: "4821", origin: "https://altro.it" })).status, 403);
  const ok = await go("/giulia-e-marco/en", { pin: "4821" });
  assert.deepEqual([ok.status, ok.location], [303, "/giulia-e-marco/en"]);
  assert.match(ok.cookie, /HttpOnly; Secure; SameSite=Lax/);
  const cookie = ok.cookie.split(";")[0];
  assert.match((await go("/giulia-e-marco", { cookie })).text, /INVITO/);
  for (let i = 0; i < 10; i++) assert.match((await go("/giulia-e-marco", { pin: "0000" })).text, /non è giusto/);
  assert.equal((await go("/giulia-e-marco", { pin: "4821" })).status, 429, "dopo 10 errori nemmeno il PIN giusto");
  assert.equal((await go("/giulia-e-marco", { pin: "4821", ip: "2.2.2.2" })).status, 303);
  files[`k/${INV}.json`] = { pin: await sha256("altra:1234"), key: "altra" };
  assert.match((await go("/giulia-e-marco", { cookie })).text, /Un invito privato/, "con un PIN nuovo si richiude");
  files[`k/${INV}.json`] = { pin: null };
  assert.match((await go("/giulia-e-marco")).text, /INVITO/);
});

test("avvisi agli sposi: un'email con il solo numero, poi non prima del giorno dopo", async () => {
  const { send, env, files } = setup();
  const sent = [];
  env.BREVO_API_KEY = "prova";
  env.fetch = async (url, init) => {
    sent.push({ url, ...JSON.parse(init.body) });
    return new Response("{}", { status: sent.length === 1 ? 500 : 201 });
  };
  files[`n/${INV}.json`] = { email: "sposi@unfold.test", lang: "it", url: `https://unfoldinvites.com/app/inviti/${INV}/ospiti` };
  const run = (hours) => worker.scheduled({ cron: "7 7-19 * * *", scheduledTime: Date.now() + hours * 3_600_000 }, env);
  await run(0);
  assert.equal(sent.length, 0);
  await send(OK);
  await run(0.1); // Brevo non risponde: si riprova
  await run(1);
  assert.equal(sent.length, 2);
  assert.deepEqual(sent[1].to, [{ email: "sposi@unfold.test" }]);
  assert.equal(sent[1].subject, "Avete una nuova risposta");
  assert.ok(!JSON.stringify(sent[1]).includes(OK.name));
  await run(2);
  assert.equal(sent.length, 2);
  // Avvisi spenti: niente email.
  env.RSVP.rows("UPDATE rsvp_responses SET updated_at = ? RETURNING id", new Date(Date.now() + 5 * 3_600_000).toISOString());
  files[`n/${INV}.json`] = { off: true };
  await run(30);
  assert.equal(sent.length, 2);
});

test("avvisi: con un planner scrive allo studio e agli sposi, una volta sola", async () => {
  const sent = [];
  let refuse = [];
  const env = {
    RSVP: fakeD1(),
    BREVO_API_KEY: "k",
    fetch: async (_, { body }) => {
      const mail = JSON.parse(body);
      sent.push(mail);
      return { ok: !refuse.includes(mail.to[0].email), status: 500 };
    },
  };
  const now = new Date("2027-05-01T10:00:00Z");
  env.RSVP.rows("INSERT INTO rsvp_responses (id, invitation_id, name, days, attending, edit_token_hash, delete_after, created_at, updated_at) VALUES ('r', ?, 'Zia', '{}', 1, 'x', '2028-01-01', ?, ?) RETURNING id", INV, "2027-05-01T09:00:00Z", "2027-05-01T09:00:00Z");
  const target = { to: [{ email: "studio@unfold.test", lang: "it", url: "https://unfoldinvites.com/pro", names: "Sofia & Matteo" }, { email: "sposi@unfold.test", lang: "en", url: "https://unfoldinvites.com/app" }, { email: "rotta", url: "https://unfoldinvites.com/" }] };
  const run = (h) => notifyCouples(env, async () => target, new Date(now.getTime() + h * 3_600_000));
  // Nessuna email partita: si riprova
  refuse = ["studio@unfold.test", "sposi@unfold.test"];
  await run(0);
  assert.equal(sent.length, 2);
  // Una sola partita: conta come inviata, così nessuno la riceve due volte
  refuse = ["studio@unfold.test"];
  await run(1);
  await run(2);
  assert.deepEqual(sent.slice(2).map((m) => [m.to[0].email, m.subject]), [
    ["studio@unfold.test", "Sofia & Matteo: una nuova risposta"],
    ["sposi@unfold.test", "You have a new reply"],
  ]);
});

test("inviti scaduti: via pagine e foto, resta il saluto; il promemoria parte una volta", async () => {
  const id = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
  const files = new Map([
    [`x/${id}.json`, ["2028-07-12", { photos: [`p/io/${id}/f.webp`] }]],
    ["x/altro.json", ["2029-01-01", { photos: ["p/altro.webp"] }]],
    [`i/${id}/v2/index.html`], [`i/${id}/v2/closing.html`], [`p/io/${id}/f.webp`], ["p/altro.webp"], [`r/${id}.json`], [`n/${id}.json`], [`k/${id}.json`], ["s/nora-e-elia.json"],
    [`e/${id}.json`, ["2028-07-01", { expiresAt: "2028-08-01T00:00:00Z", to: [{ email: "sposi@unfold.test", lang: "it", url: "https://unfoldinvites.com/app/x/scarica", names: "Nora & <Elia>" }] }]],
  ]);
  const sent = [];
  let up = false;
  const env = {
    BREVO_API_KEY: "k",
    fetch: async (_, { body }) => (sent.push(JSON.parse(body)), { ok: up, status: 500 }),
    INVITI: {
      list: async ({ prefix }) => ({ truncated: false, objects: [...files].filter(([k]) => k.startsWith(prefix)).map(([key, v]) => ({ key, customMetadata: { deleteAfter: v?.[0] } })) }),
      delete: async (k) => [k].flat().forEach((x) => files.delete(x)),
    },
  };
  const read = async (key) => files.get(key)?.[1] ?? null;
  await purgeExpired(env, read, new Date("2028-07-12T03:00:00Z"));
  assert.ok(files.has(`i/${id}/v2/index.html`), "il giorno stesso c'è ancora");
  await purgeExpired(env, read, new Date("2028-07-13T03:00:00Z"));
  assert.deepEqual([...files.keys()].sort(), [`e/${id}.json`, `i/${id}/v2/closing.html`, `k/${id}.json`, "p/altro.webp", "s/nora-e-elia.json", "x/altro.json"].sort());
  await remindExpiry(env, read, new Date("2028-07-02T03:00:00Z"));
  assert.ok(files.has(`e/${id}.json`), "se l'email non parte si riprova");
  up = true;
  await remindExpiry(env, read, new Date("2028-07-03T03:00:00Z"));
  await remindExpiry(env, read, new Date("2028-07-04T03:00:00Z"));
  assert.equal(sent.length, 2);
  assert.equal(sent[1].subject, "L'invito di Nora & <Elia> resta online fino al 1 agosto 2028");
  assert.ok(!sent[1].htmlContent.includes("<Elia>"));
});

test("PIN: tentativi in parallelo e da tanti indirizzi non aggirano i limiti", async () => {
  const lock = { pin: await sha256("k:4821"), key: "k" };
  const e = { RSVP: fakeD1(), RATE_SECRET: "x" };
  const tryPin = (pin, ip) => checkPin(e, new Request("https://unfoldinvites.com/a", { headers: { "CF-Connecting-IP": ip } }), INV, lock, pin);
  const burst = await Promise.all(Array.from({ length: 50 }, () => tryPin("0000", "3.3.3.3")));
  assert.equal(burst.filter((r) => r === "wrong").length, 10);
  // Il PIN giusto non consuma tentativi
  for (let i = 0; i < 20; i++) assert.equal(await tryPin("4821", "4.4.4.4"), "ok");
  for (let i = 0; i < 90; i++) assert.equal(await tryPin("0000", `5.5.5.${i}`), "wrong");
  assert.equal(await tryPin("0000", "6.6.6.6"), "limit", "cento errori all'ora per invito, da qualunque indirizzo");
});

test("pulizia: le liste invitati scadute si cancellano da R2", async () => {
  const deleted = [];
  const list = [["g/a.json", "2027-01-01"], ["g/b.json", "2027-12-31"], ["g/c.json", undefined]].map(([key, deleteAfter]) => ({ key, customMetadata: { deleteAfter } }));
  const INVITI = { list: async () => ({ objects: list, truncated: false }), delete: async (k) => deleted.push(...[k].flat()) };
  await purge({ RSVP: fakeD1(), INVITI }, async () => null, new Date("2027-06-01T03:00:00Z"));
  assert.deepEqual(deleted, ["g/a.json"]);
});
