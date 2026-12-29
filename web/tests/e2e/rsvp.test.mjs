// Risposte degli ospiti: gli sposi pubblicano, un ospite risponde dal suo telefono e corregge.
// L'invito pubblicato lo serve il codice vero del Worker (workers/inviti) con R2 letto dal disco
// e D1 su SQLite; l'app è "spenta": se una richiesta le arrivasse, il test fallirebbe.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { handle } from "../../../workers/inviti/src/index.js";
import { fakeD1 } from "../../../workers/inviti/test/d1.js";
import { BASE, chromium, newPage, signIn, sql } from "./helpers.mjs";

const STORE = process.env.PUBLISH_DIR ?? path.resolve(import.meta.dirname, "../../.published");
const PORT = 54397;
const GUEST = `http://localhost:${PORT}`;
const TYPES = { css: "text/css", js: "text/javascript", webp: "image/webp", svg: "image/svg+xml", woff2: "font/woff2", mp3: "audio/mpeg", json: "application/json" };

let browser, server, db;
before(async () => {
  browser = await chromium.launch();
  // Lo stesso file che legge l'app in locale (web/src/lib/guests/server.ts).
  await mkdir(STORE, { recursive: true });
  db = fakeD1(path.join(STORE, "rsvp.sqlite"));
  const env = {
    RSVP: db,
    RATE_SECRET: "e2e",
    INVITI: {
      async get(key) {
        const body = await readFile(path.join(STORE, key)).catch(() => null);
        return body && { body, text: async () => body.toString(), httpEtag: `"${key}"`, json: async () => JSON.parse(body.toString()), writeHttpMetadata: (h) => h.set("Content-Type", TYPES[key.split(".").pop()] ?? "application/octet-stream") };
      },
    },
    APP: { fetch: async (r) => new Response(`app: ${new URL(r.url).pathname}`, { status: 503 }) },
  };
  server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const r = await handle(new Request(GUEST + req.url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }), env);
    const headers = Object.fromEntries(r.headers);
    // In locale niente https: la pagina non deve cercarlo.
    if (headers["content-security-policy"]) headers["content-security-policy"] = headers["content-security-policy"].replace("; upgrade-insecure-requests", "");
    res.writeHead(r.status, headers).end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise((r) => server.listen(PORT, r));
});
after(async () => {
  await browser?.close();
  server?.close();
});

const rand = () => Math.random().toString(36).slice(2, 8);
const rows = (id) => db.rows("SELECT * FROM rsvp_responses WHERE invitation_id = ?", id);

/** Solo per guardare il modulo: SHOT=<cartella> node --test tests/e2e/rsvp.test.mjs */
async function shot(p, file) {
  await p.addStyleTag({ content: "body > *:not(:has(.rsvp)) { display: none !important } html, body { overflow: visible !important; height: auto !important }" });
  await p.waitForTimeout(700);
  await p.locator(".rsvp").screenshot({ path: file, animations: "disabled" });
}

/** Un invito Complete pubblicato, con la festa di `days` giorni. */
async function publishInvite(page, envelope, days) {
  await signIn(page, `rsvp-${Date.now()}-${rand()}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByRole("radio", { name: new RegExp(envelope) }).click();
  await page.getByLabel("Primo nome").fill("Nora");
  await page.getByLabel("Secondo nome").fill("Elia");
  await page.getByLabel("Il giorno del sì").fill("2027-10-02");
  await page.getByLabel("Dove").fill("Spoleto");
  await page.getByRole("radio", { name: /^Complete/ }).click();
  await page.getByRole("radio", { name: days }).first().click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  const slug = `nora-elia-${rand()}`;
  sql(`update invitations set slug = '${slug}', unlocked_at = now() where id = '${id}'`);
  await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
  await page.getByRole("button", { name: "Pubblica il nostro invito" }).click();
  await page.waitForURL(`${BASE}/app/inviti/${id}/pubblicato`);
  return { id, slug };
}

for (const envelope of ["Madreperla", "Santorini", "Zagara"]) {
  test(`${envelope}: l'ospite risponde per giorno, corregge e la risposta è salvata`, async () => {
    const { page, context } = await newPage(browser);
    const { id, slug } = await publishInvite(page, envelope, /^(2|Due)/);
    await context.close();

    const guest = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "it-IT", reducedMotion: "reduce" });
    const p = await guest.newPage();
    const problems = [];
    p.on("pageerror", (e) => problems.push(e.message));
    p.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
    p.on("console", (m) => m.type() === "error" && problems.push(m.text()));
    const openInvite = async () => {
      await p.goto(`${GUEST}/${slug}`);
      await p.locator(".rsvp[data-ready]").waitFor({ state: "attached" });
      // Finché la busta è chiusa il contenuto è inerte. L'apertura è provata altrove: qui serve il modulo.
      await p.evaluate(() => document.querySelectorAll("[inert]").forEach((el) => el.removeAttribute("inert")));
    };
    await openInvite();
    const form = p.locator(".rsvp__form");
    const count = (name) => form.locator(`[data-counter="${name}"]`);
    const done = () =>
      p.locator(".rsvp__done").waitFor({ state: "visible", timeout: 8000 }).catch(async (e) => {
        throw new Error(`${e.message}\n${await form.innerText()}\n${problems.join("\n")}`);
      });
    const press = (loc) => loc.evaluate((el) => el.click());

    // Senza risposte per ogni giorno non parte
    await form.locator("#rsvp-name").fill("Zia Paola");
    await press(form.locator(".rsvp__submit"));
    assert.equal(rows(id).length, 0);
    const days = await form.locator('input[value="yes"]').count();
    assert.equal(days, 2);
    await press(form.locator('input[value="yes"]').nth(0));
    await press(form.locator('input[value="no"]').nth(1));
    await press(count("companions").locator('[data-step="1"]'));
    await press(count("children").locator('[data-step="1"]'));
    await press(count("vegetarians").locator('[data-step="1"]'));
    // Il massimo vale per adulti e bambini insieme
    const max = JSON.parse(await readFile(path.join(STORE, `r/${id}.json`), "utf8")).maxCompanions;
    assert.equal(await count("children").locator('[data-step="1"]').isDisabled(), max === 2);
    // Esigenze alimentari: solo con il consenso
    await form.locator("#rsvp-allergies").fill("noci");
    await press(form.locator(".rsvp__submit"));
    assert.equal(rows(id).length, 0);
    await press(form.locator('input[name="allergiesConsent"]'));
    await press(form.locator(".rsvp__submit"));
    await done();
    assert.match(await p.locator(".rsvp__recap").innerText(), /Bambini\s+1/i);
    let [row] = rows(id);
    assert.deepEqual([row.name, Object.values(JSON.parse(row.days)), row.companions, row.children, row.vegetarians, row.allergies], ["Zia Paola", [true, false], 1, 1, 1, "noci"]);

    if (process.env.SHOT) await shot(p, `${process.env.SHOT}/rsvp-${envelope}-fatto.png`);

    // Riapre l'invito: la risposta è lì, e si corregge
    await openInvite();
    await done();
    await press(p.locator(".rsvp__edit"));
    assert.equal(await count("children").locator(".stepper__val").innerText(), "1");
    if (process.env.SHOT) await shot(p, `${process.env.SHOT}/rsvp-${envelope}.png`);
    await press(form.locator('input[value="yes"]').nth(1));
    await press(count("children").locator('[data-step="-1"]'));
    await press(form.locator(".rsvp__submit"));
    await done();
    [row] = rows(id);
    assert.equal(rows(id).length, 1, "una correzione, non una seconda risposta");
    assert.deepEqual([Object.values(JSON.parse(row.days)), row.children], [[true, true], 0]);
    assert.deepEqual(problems, []);
    await guest.close();
  });
}

test("lista invitati: link personale con i soli giorni del nucleo, risposta abbinata, totali e catering", async () => {
  const { page, problems, context } = await newPage(browser, { permissions: ["clipboard-read", "clipboard-write"] });
  const { id } = await publishInvite(page, "Madreperla", /^(3|Tre)/);
  await page.goto(`${BASE}/app/inviti/${id}/ospiti`);
  const add = async (name, people, off = []) => {
    if (!(await page.getByLabel("Nome", { exact: true }).isVisible())) await page.getByRole("button", { name: "Aggiungi invitati" }).click();
    await page.getByLabel("Nome", { exact: true }).fill(name);
    await page.getByLabel("Persone").fill(String(people));
    for (const d of off) await page.getByRole("checkbox", { name: d }).uncheck();
    await page.getByRole("button", { name: "Aggiungi", exact: true }).click();
    // Il modulo si svuota quando il nucleo è salvato
    await page.waitForFunction(() => document.getElementById("nucleo-nome").value === "");
  };
  await add("Famiglia Ferri", 6, [/^Ven/, /^Sab/]);
  await page.getByRole("button", { name: "Chiudi", exact: true }).click();
  await add("Nonna Rina", 1);
  await page.getByRole("button", { name: "Chiudi", exact: true }).click();
  // I Ferri sono invitati solo la domenica
  assert.equal(await page.getByRole("button", { name: /^Famiglia Ferri/ }).count(), 0);
  await page.getByRole("button", { name: /^Dom/ }).click();
  await page.getByRole("button", { name: /^Famiglia Ferri/ }).click();
  await page.getByRole("button", { name: "Copia il link" }).click();
  const link = new URL(await page.evaluate(() => navigator.clipboard.readText()));
  assert.match(link.search, /^\?i=[a-z2-7]{16}$/);
  const stored = await readFile(path.join(STORE, `g/${id}.json`), "utf8");
  assert.ok(!stored.includes(link.searchParams.get("i")), "il codice non è salvato in chiaro");

  // L'ospite apre il suo link
  const guest = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "it-IT", reducedMotion: "reduce" });
  const p = await guest.newPage();
  await p.goto(`${GUEST}${link.pathname}${link.search}`);
  await p.locator(".rsvp[data-ready]").waitFor({ state: "attached" });
  await p.evaluate(() => document.querySelectorAll("[inert]").forEach((el) => el.removeAttribute("inert")));
  const html = await p.content();
  assert.ok(!html.includes("giorno-d1") && !html.includes("giorno-d2"), "gli altri giorni non ci sono");
  const form = p.locator(".rsvp__form");
  const press = (loc) => loc.evaluate((el) => el.click());
  assert.equal(await form.locator("#rsvp-name").inputValue(), "Famiglia Ferri");
  assert.equal(await form.locator('input[value="yes"]').count(), 1);
  if (process.env.SHOT) await shot(p, `${process.env.SHOT}/rsvp-nucleo.png`);
  await press(form.locator('input[value="yes"]'));
  for (let i = 0; i < 3; i++) await press(form.locator('[data-counter="companions"] [data-step="1"]'));
  await press(form.locator('[data-counter="children"] [data-step="1"]'));
  await press(form.locator(".rsvp__submit"));
  await p.locator(".rsvp__done").waitFor({ state: "visible" });
  await guest.close();
  const [row] = rows(id);
  assert.ok(row.guest_id);
  assert.equal(row.days, '{"after":true}');

  // Una risposta libera di Nonna Rina, da abbinare
  const free = await fetch(`${GUEST}/_r/${id}`, { method: "POST", headers: { Origin: GUEST, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Rina Rossi", days: { d1: false, d2: true, d3: true }, companions: 0, children: 0, vegetarians: 1, allergies: "=noci", allergiesConsent: true, lang: "it" }) });
  assert.equal(free.status, 201);
  await page.reload();
  await page.getByRole("button", { name: /^Dom/ }).click();
  await page.getByRole("button", { name: /^Rina Rossi/ }).click();
  await page.getByLabel("È qualcuno della lista?").selectOption({ label: "Nonna Rina" });
  await page.getByRole("button", { name: /^Rina Rossi/ }).waitFor({ state: "detached" });
  // 5 Ferri e la nonna; il sesto Ferri conta come No
  await page.getByText("Ci saranno 6").waitFor();
  await page.getByText("su 7 invitati").waitFor();
  assert.equal(await page.getByRole("button", { name: /^Famiglia Ferri \+ 4/ }).count(), 1);
  if (process.env.SHOT) {
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${process.env.SHOT}/ospiti.png`, fullPage: true });
  }
  const csv = await (await context.request.get(`${BASE}/api/inviti/${id}/catering?giorno=after`)).text();
  assert.match(csv, /Famiglia Ferri;4;1;0;;/);
  assert.match(csv, /Nonna Rina;1;0;1;'=noci;/);
  assert.match(csv, /Totale;5;1;1;1;/);
  assert.deepEqual(problems, []);

  // Un'altra coppia non vede niente
  const other = await newPage(browser);
  await signIn(other.page, `rsvp-altri-${rand()}@unfold.test`, "/app");
  assert.equal((await other.page.goto(`${BASE}/app/inviti/${id}/ospiti`)).status(), 404);
  assert.equal((await other.context.request.get(`${BASE}/api/inviti/${id}/catering?giorno=after`)).status(), 404);
  await other.context.close();
  await context.close();
});
