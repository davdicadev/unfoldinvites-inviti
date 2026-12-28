// Risposte degli ospiti: gli sposi pubblicano, un ospite risponde dal suo telefono e corregge.
// L'invito pubblicato lo serve il codice vero del Worker (workers/inviti) con R2 letto dal disco
// e D1 su SQLite; l'app è "spenta": se una richiesta le arrivasse, il test fallirebbe.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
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
  db = fakeD1();
  const env = {
    RSVP: db,
    RATE_SECRET: "e2e",
    INVITI: {
      async get(key) {
        const body = await readFile(path.join(STORE, key)).catch(() => null);
        return body && { body, httpEtag: `"${key}"`, json: async () => JSON.parse(body.toString()), writeHttpMetadata: (h) => h.set("Content-Type", TYPES[key.split(".").pop()] ?? "application/octet-stream") };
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

for (const envelope of ["Madreperla", "Santorini", "Zagara"]) {
  test(`${envelope}: l'ospite risponde per giorno, corregge e la risposta è salvata`, async () => {
    const { page, context } = await newPage(browser);
    await signIn(page, `rsvp-${Date.now()}-${rand()}@unfold.test`, "/app/inizia");
    await page.evaluate(() => localStorage.clear());
    await page.getByRole("radio", { name: new RegExp(envelope) }).click();
    await page.getByLabel("Primo nome").fill("Nora");
    await page.getByLabel("Secondo nome").fill("Elia");
    await page.getByLabel("Il giorno del sì").fill("2027-10-02");
    await page.getByLabel("Dove").fill("Spoleto");
    await page.getByRole("radio", { name: /^Complete/ }).click();
    await page.getByRole("radio", { name: /^(2|Due)/ }).first().click();
    await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
    await page.waitForURL(/\/modifica\/giorni$/);
    const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
    const slug = `nora-elia-${rand()}`;
    sql(`update invitations set slug = '${slug}', unlocked_at = now() where id = '${id}'`);
    await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
    await page.getByRole("button", { name: "Pubblica il nostro invito" }).click();
    await page.waitForURL(`${BASE}/app/inviti/${id}/pubblicato`);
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
