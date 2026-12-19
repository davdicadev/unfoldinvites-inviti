// Passo Musica: libreria, ascolto, brani base per Essential, controlli del server.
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

const saved = (page) => page.locator('[role="status"][data-status="saved"]').waitFor();

async function draftOnMusic(page, tier) {
  await signIn(page, `musica-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Elena");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il giorno del sì").fill("2027-07-10");
  await page.getByLabel("Dove").fill("Verona");
  await page.getByRole("radio", { name: new RegExp(`^${tier}`) }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  await page.goto(`${BASE}/app/inviti/${id}/modifica/musica`);
  await page.getByRole("heading", { level: 1, name: "La colonna sonora" }).waitFor();
  return id;
}

test("Complete: scelgo un brano, lo ascolto, arriva nell'anteprima; poi senza musica", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await draftOnMusic(page, "Complete");
  const group = page.getByRole("radiogroup", { name: "Libreria Unfold" });
  assert.equal(await group.getByRole("radio", { name: /Brano del modello/ }).getAttribute("aria-checked"), "true");
  assert.equal(await group.getByRole("radio", { name: /Brano nascosto/ }).count(), 0, "i brani non pubblicati non si vedono");

  // Ascolto: il lettore parte davvero (file dalla libreria, CSP compresa)
  await page.getByRole("button", { name: "Ascolta «Promessa»" }).click();
  await page.getByRole("button", { name: "Metti in pausa «Promessa»" }).waitFor();
  assert.ok(await page.locator("audio").evaluate((a) => !a.paused && a.currentSrc.endsWith("/music/promessa.mp3")));
  await page.getByRole("button", { name: "Metti in pausa «Promessa»" }).click();

  await group.getByRole("radio", { name: /Promessa/ }).click();
  assert.equal(await group.getByRole("radio", { name: /Promessa/ }).getAttribute("aria-checked"), "true");
  await saved(page);
  await page.reload();
  assert.equal(await page.getByRole("radio", { name: /Promessa/ }).getAttribute("aria-checked"), "true");
  assert.equal(await page.getByRole("radio", { name: /Brano del modello/ }).count(), 0);

  const preview = await context.newPage();
  await preview.goto(`${BASE}/frame/invito/${id}?open=1`);
  assert.match(await preview.content(), /storage\/v1\/object\/public\/music\/promessa\.mp3/);

  // Tastiera: freccia giù sceglie il brano successivo
  await page.getByRole("radio", { name: /Promessa/ }).focus();
  await page.keyboard.press("ArrowDown");
  assert.equal(await page.getByRole("radio", { name: /Luce di giugno/ }).getAttribute("aria-checked"), "true");

  await page.getByRole("radio", { name: /Senza musica/ }).click();
  await saved(page);
  await preview.reload();
  assert.doesNotMatch(await preview.content(), /\.mp3/);
  assert.deepEqual(problems, []);
  await context.close();
});

test("Essential: brani base liberi, gli altri passano dalla schermata Complete", async () => {
  const { page, context } = await newPage(browser);
  await draftOnMusic(page, "Essential");
  await page.getByText("Con Essential scegliete tra i brani base").waitFor();
  await page.getByRole("radio", { name: /Valzer sul lago/ }).click();
  assert.equal(await page.getByRole("radio", { name: /Valzer sul lago/ }).getAttribute("aria-checked"), "true");
  await saved(page);

  await page.getByRole("radio", { name: /Ultimo ballo/ }).click();
  await page.getByRole("heading", { name: "Questa scelta è in Complete" }).waitFor();
  await page.getByText("Tutta la libreria musicale è inclusa nella versione Complete").waitFor();
  await page.getByRole("button", { name: /Resto su Essential ·/ }).click();
  assert.equal(await page.getByRole("radio", { name: /Valzer sul lago/ }).getAttribute("aria-checked"), "true");

  await page.getByRole("radio", { name: /Ultimo ballo/ }).click();
  await page.getByRole("button", { name: /Passa a Complete ·/ }).click();
  assert.equal(await page.getByRole("radio", { name: /Ultimo ballo/ }).getAttribute("aria-checked"), "true");
  await saved(page);
  await context.close();
});
