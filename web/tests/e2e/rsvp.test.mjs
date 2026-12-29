// Risposte degli ospiti: gli sposi pubblicano, un ospite risponde dal suo telefono e corregge.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { BASE, chromium, newPage, signIn } from "./helpers.mjs";
import { publishInvite, rand, serveInvites, STORE } from "./inviti.mjs";

let browser, invites, db, GUEST;
before(async () => {
  invites = await serveInvites(54397);
  browser = await chromium.launch();
  db = invites.db;
  GUEST = invites.origin;
});
after(async () => {
  await browser?.close();
  invites?.close();
});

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

test("Essential: risposta semplice, area sposi con totali, funzioni Complete chiuse sul server", async () => {
  const { page, problems, context } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
  const { id, slug } = await publishInvite(page, "Santorini", null);
  const cfg = JSON.parse(await readFile(path.join(STORE, `r/${id}.json`), "utf8"));
  assert.deepEqual([cfg.mode, cfg.days.length, cfg.maxCompanions], ["simple", 1, 9]);

  const guest = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "it-IT", reducedMotion: "reduce" });
  const p = await guest.newPage();
  const press = (loc) => loc.evaluate((el) => el.click());
  const openInvite = async () => {
    await p.goto(`${GUEST}/${slug}`);
    await p.locator(".rsvp[data-ready]").waitFor({ state: "attached" });
    await p.evaluate(() => document.querySelectorAll("[inert]").forEach((el) => el.removeAttribute("inert")));
  };
  await openInvite();
  const form = p.locator(".rsvp__form");
  const people = form.locator('[data-counter="people"]');
  assert.equal(await form.locator('[name="allergies"], [name="notes"], [data-counter="children"]').count(), 0);
  assert.equal(await people.isVisible(), false, "le persone si chiedono solo a chi viene");
  await form.locator("#rsvp-name").fill("Zia Paola");
  await press(form.locator('input[value="yes"]'));
  await people.waitFor();
  assert.equal(await people.locator(".stepper__val").innerText(), "1");
  for (let i = 0; i < 3; i++) await press(people.locator('[data-step="1"]'));
  if (process.env.SHOT) await shot(p, `${process.env.SHOT}/rsvp-semplice.png`);
  await press(form.locator(".rsvp__submit"));
  await p.locator(".rsvp__done").waitFor({ state: "visible" });
  assert.match(await p.locator(".rsvp__recap").innerText(), /In quanti sarete\s+4/i);
  assert.deepEqual([rows(id)[0].companions, rows(id)[0].children], [3, 0]);
  // Corregge dallo stesso telefono
  await openInvite();
  await p.locator(".rsvp__done").waitFor({ state: "visible" });
  await press(p.locator(".rsvp__edit"));
  assert.equal(await people.locator(".stepper__val").innerText(), "4");
  await press(people.locator('[data-step="-1"]'));
  await press(form.locator(".rsvp__submit"));
  await p.locator(".rsvp__done").waitFor({ state: "visible" });
  assert.deepEqual([rows(id).length, rows(id)[0].companions], [1, 2]);
  await guest.close();

  // Una richiesta manipolata: allergie, bambini e note non si salvano
  const forged = await fetch(`${GUEST}/_r/${id}`, { method: "POST", headers: { Origin: GUEST, "Content-Type": "application/json" }, body: JSON.stringify({ name: "Furbo Rossi", days: { [cfg.days[0]]: false }, companions: 0, children: 2, vegetarians: 1, allergies: "noci", allergiesConsent: true, notes: "x", lang: "it" }) });
  assert.equal(forged.status, 201);
  const bad = rows(id).find((r) => r.name === "Furbo Rossi");
  assert.deepEqual([bad.children, bad.vegetarians, bad.allergies, bad.notes], [0, 0, null, null]);

  // Area sposi: elenco e totali, niente lista invitati né esportazione
  await page.goto(`${BASE}/app/inviti/${id}/ospiti`);
  await page.getByText("Persone presenti: 3").waitFor();
  await page.getByText("Assenti: 1").waitFor();
  await page.getByRole("button", { name: /^Zia Paola/ }).waitFor();
  await page.getByRole("heading", { name: "Incluso nel Complete" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Aggiungi invitati" }).count() + await page.getByText("Esporta per il catering").count(), 0);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/ospiti-essential.png`, fullPage: true });
  assert.equal((await context.request.get(`${BASE}/api/inviti/${id}/catering?giorno=main`)).status(), 403);
  await page.goto(`${BASE}/app`);
  await page.getByText("Zia Paola").waitFor();

  // Editor: la sezione dice cosa c'è nel Complete, senza bloccare
  await page.goto(`${BASE}/app/inviti/${id}/modifica/sezioni`);
  await page.locator("ol > li button[aria-expanded]", { hasText: "Conferma la presenza" }).click();
  await page.getByLabel("Rispondere entro").waitFor();
  assert.equal(await page.getByLabel(/Accompagnatori massimi/).count(), 0);
  await page.getByText("Incluso nel Complete").waitFor();
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/editor-essential.png` });
  assert.deepEqual(problems, []);
  await context.close();
});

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

  // Home degli sposi: aperture e ultime risposte
  await page.getByRole("link", { name: "Home" }).click();
  await page.getByRole("heading", { level: 1, name: "Nora & Elia" }).waitFor();
  assert.match(await page.locator("li", { hasText: "Famiglia Ferri" }).innerText(), /\+ 4\s+Ci sarà/);
  assert.match(await page.locator("li", { hasText: "apertura" }).innerText(), /^1/);
  await page.getByText("Solo sabato, domenica · vegetariano").waitFor();
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/home.png`, fullPage: true });
  assert.deepEqual(problems, []);

  // Un'altra coppia non vede niente
  const other = await newPage(browser);
  await signIn(other.page, `rsvp-altri-${rand()}@unfold.test`, "/app");
  assert.equal((await other.page.goto(`${BASE}/app/inviti/${id}/ospiti`)).status(), 404);
  assert.equal((await other.context.request.get(`${BASE}/api/inviti/${id}/catering?giorno=after`)).status(), 404);
  await other.context.close();
  await context.close();
});
