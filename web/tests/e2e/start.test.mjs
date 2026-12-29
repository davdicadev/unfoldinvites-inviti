// "Si comincia" (D4-Inizia): scelta della versione, schermata Complete, creazione della bozza.
// Servono Supabase locale (con i dati finti) e l'app avviata su :3000.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { BASE, chromium, newPage, signIn } from "./helpers.mjs";

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
});

async function fillCouple(page) {
  await page.getByLabel("Primo nome").fill("Sara");
  await page.getByLabel("Secondo nome").fill("Davide");
  await page.getByLabel("Il giorno del sì").fill("2027-09-18");
  await page.getByLabel("Dove").fill("Ravello, Costiera Amalfitana");
}

test("Essential: due giorni aprono la schermata Complete; si può restare o passare", async () => {
  const { page, problems, context } = await newPage(browser);
  await signIn(page, `inizia-${Date.now()}@unfold.test`, "/app/inizia");
  assert.equal(await page.getByRole("heading", { level: 1 }).innerText(), "Prima la busta, poi la vostra storia");

  // Tre buste, Madreperla scelta
  const envelopes = page.getByRole("radiogroup", { name: "Collezione" }).getByRole("radio");
  assert.equal(await envelopes.count(), 3);
  // Ogni busta ha la sua anteprima vera (foto della busta chiusa), caricata
  const previews = page.getByRole("radiogroup", { name: "Collezione" }).locator("img");
  assert.equal(await previews.count(), 3);
  await page.waitForFunction(() => [...document.querySelectorAll('[role="radiogroup"] img')].every((i) => i.complete && i.naturalWidth > 0));
  await page.getByRole("radio", { name: /Zagara/ }).click();
  assert.equal(await page.getByRole("radio", { name: /Zagara/ }).getAttribute("aria-checked"), "true");
  assert.equal(await page.getByRole("link", { name: /Apri la demo di Zagara/ }).getAttribute("href"), "/frame/demo/zagara");

  // Prezzi nelle due versioni
  assert.match(await page.getByRole("radio", { name: /^Essential/ }).innerText(), /59\s€/);
  assert.match(await page.getByRole("radio", { name: /^Complete/ }).innerText(), /119\s€/);
  // Complete comprende Save the Date e 3D Pop-Up; con Essential si aggiungono a parte
  assert.match(await page.getByRole("radio", { name: /^Complete/ }).innerText(), /Inclusi il Save the Date e il 3D Pop-Up/);
  assert.match(await page.getByRole("radio", { name: /^Essential/ }).innerText(), /Save the Date e 3D Pop-Up si aggiungono a parte/);

  await page.getByRole("radio", { name: /^Essential/ }).click();
  await page.getByRole("radio", { name: /Due giorni/ }).click();

  // Schermata Complete al posto del modulo, non un popup
  const heading = page.getByRole("heading", { name: "Questa scelta è in Complete" });
  await heading.waitFor();
  assert.ok(await heading.evaluate((el) => el === document.activeElement), "il titolo riceve il focus");
  assert.equal(await page.locator("form").isVisible(), false);
  await page.getByText(/Con Complete arrivano anche il Save the Date e il Save the Date 3D Pop-Up/).waitFor();
  const stdRow = page.getByRole("row", { name: /Save the Date, con lo stesso design/ });
  assert.match(await stdRow.innerText(), /A parte · 39\s€/);
  assert.match(await page.getByRole("row", { name: /Save the Date 3D Pop-Up/ }).innerText(), /A parte · 39\s€/);

  // Confronto con i prezzi delle due versioni
  const table = page.getByRole("table", { name: "Funzioni e prezzo di Essential e Complete" });
  assert.match(await table.locator("tfoot").innerText(), /59\s€[\s\S]*119\s€/);
  await page.getByRole("button", { name: /Passa a Complete · 119\s€/ }).waitFor();
  await page.getByRole("button", { name: /Resto su Essential · 59\s€/ }).waitFor();

  // "Resto su Essential": la scelta non passa
  await page.getByRole("button", { name: "Resto su Essential" }).last().click();
  assert.equal(await page.getByRole("radio", { name: "Un giorno", exact: true }).getAttribute("aria-checked"), "true");
  assert.equal(await page.getByRole("radio", { name: /^Essential/ }).getAttribute("aria-checked"), "true");

  // English → schermata → "Passa a Complete": versione Complete e inglese attivo
  await page.getByRole("button", { name: /English/ }).click();
  await page.getByRole("button", { name: "Passa a Complete" }).click();
  assert.equal(await page.getByRole("radio", { name: /^Complete/ }).getAttribute("aria-checked"), "true");
  assert.equal(await page.getByRole("button", { name: /English/ }).getAttribute("aria-pressed"), "true");

  // Con Complete, i giorni non chiedono nulla
  await page.getByRole("radio", { name: /Tre giorni/ }).click();
  assert.equal(await page.getByRole("radio", { name: /Tre giorni/ }).getAttribute("aria-checked"), "true");
  assert.deepEqual(problems, []);
  await context.close();
});

test("campi mancanti: errori sui campi, nessuna bozza", async () => {
  const { page, context } = await newPage(browser);
  await signIn(page, `vuoto-${Date.now()}@unfold.test`, "/app/inizia");
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.getByRole("alert").filter({ hasText: "Manca qualcosa" }).waitFor();
  assert.equal(await page.getByLabel("Primo nome").getAttribute("aria-invalid"), "true");
  assert.match(page.url(), /\/app\/inizia$/);
  await context.close();
});

test("crea la bozza Complete di tre giorni e la mostra in anteprima con filigrana", async () => {
  const { page, problems, context } = await newPage(browser);
  await signIn(page, `bozza-${Date.now()}@unfold.test`, "/app/inizia");
  await fillCouple(page);
  await page.getByRole("radio", { name: /Tre giorni/ }).click();
  await page.getByRole("button", { name: /English/ }).click();

  // Le scelte restano dopo un ricaricamento (sul dispositivo, solo per questo account)
  await page.reload();
  // Le scelte tornano appena la pagina è attiva, non nell'HTML iniziale
  await page.waitForFunction(() => document.querySelector("input[name=partner1]")?.value === "Sara");
  assert.equal(await page.getByRole("radio", { name: /Tre giorni/ }).getAttribute("aria-checked"), "true");

  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/app\/inviti\/[0-9a-f-]{36}\/modifica\/giorni$/);
  await page.getByRole("heading", { name: "I giorni di festa" }).waitFor();
  assert.equal(await page.getByRole("radio", { name: /Tre giorni/ }).getAttribute("aria-checked"), "true");

  const href = await page.getByRole("link", { name: "Anteprima" }).getAttribute("href");
  assert.match(href, /^\/app\/inviti\/[0-9a-f-]{36}\/anteprima\?da=giorni$/);
  const id = href.split("/")[3];
  const preview = await context.newPage();
  await preview.goto(`${BASE}/frame/invito/${id}?open=1`);
  assert.match(await preview.locator(".cover__place").first().innerText(), /Ravello · Costiera Amalfitana/i);
  assert.ok(await preview.locator("[data-watermark]").count(), "filigrana presente");
  // Separatori dei giorni che hanno sezioni: welcome party e grande giorno (il brunch
  // non ne ha ancora, si aggiungono nell'editor). I tre giorni sono nei test unitari.
  assert.equal(await preview.locator(".day-marker").count(), 2);

  // In area sposi compare la bozza
  await page.goto(`${BASE}/app`);
  await page.getByRole("link", { name: "Sara & Davide", exact: true }).waitFor();
  assert.match(await page.getByRole("link", { name: "Sara & Davide", exact: true }).getAttribute("href"), /\/modifica\/giorni$/);
  assert.deepEqual(problems, []);
  await context.close();
});

test("l'anteprima di una bozza altrui non si apre", async () => {
  const { page, context } = await newPage(browser);
  await signIn(page, `curioso-${Date.now()}@unfold.test`);
  const res = await page.goto(`${BASE}/frame/invito/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb`);
  assert.equal(res.status(), 404);
  await context.close();
});

test("Due account sullo stesso browser: il secondo non vede le scelte del primo", async () => {
  const { page, problems, context } = await newPage(browser);
  // Dati lasciati nel browser da una versione precedente: vanno cancellati.
  await context.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("unfold.inizia.v1", JSON.stringify({ partner1: "Vecchio", partner2: "Dato" }));
      sessionStorage.setItem("seeded", "1");
    }
  });
  await signIn(page, `primo-${Date.now()}@unfold.test`, "/app/inizia");
  await page.getByLabel("Primo nome").waitFor();
  assert.equal(await page.getByLabel("Primo nome").inputValue(), "");
  assert.equal(await page.evaluate(() => localStorage.getItem("unfold.inizia.v1")), null);
  await fillCouple(page);
  await page.reload();
  // Le scelte tornano appena la pagina è attiva, non nell'HTML iniziale
  await page.waitForFunction(() => document.querySelector("input[name=partner1]")?.value === "Sara");

  // Un altro account: modulo vuoto e nessuna traccia del primo
  await page.goto(`${BASE}/app/aiuto`);
  await page.getByRole("button", { name: "Esci" }).click();
  await page.waitForURL(/\/app\/accesso/);
  await signIn(page, `secondo-${Date.now()}@unfold.test`, "/app/inizia");
  await page.getByLabel("Primo nome").waitFor();
  for (const label of ["Primo nome", "Secondo nome", "Il giorno del sì", "Dove"]) {
    assert.equal(await page.getByLabel(label).inputValue(), "", label);
  }
  const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("unfold.")));
  // All'accesso si è cancellato tutto: resta al massimo la voce del secondo account.
  assert.ok(keys.length <= 1 && keys.every((k) => k.startsWith("unfold.inizia.v2.")), keys.join(","));

  assert.deepEqual(problems, []);
  await context.close();
});
