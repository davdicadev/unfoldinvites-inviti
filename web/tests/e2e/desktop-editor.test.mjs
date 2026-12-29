// Editor da computer (D4-Desktop-Editor): passi a sinistra, campi al centro,
// anteprima dal vivo a destra che si aggiorna dopo ogni salvataggio.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium, newPage, signIn } from "./helpers.mjs";

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
});

const DESKTOP = { viewport: { width: 1440, height: 900 } };
const shown = (page) => page.frameLocator('iframe[data-live-preview="shown"]');

test("editor da computer: passi, barra in alto e anteprima dal vivo", async () => {
  const { page, problems, context } = await newPage(browser, DESKTOP);
  await signIn(page, `desktop-${Date.now()}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Giulia");
  // Un nome diverso a ogni prova: gli indirizzi proposti restano liberi anche dopo tante prove.
  await page.getByLabel("Secondo nome").fill(`Marco${Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 5)}`);
  await page.getByLabel("Il giorno del sì").fill("2027-06-12");
  await page.getByLabel("Dove").fill("Bellagio");
  await page.getByRole("radio", { name: /^Complete/ }).click();
  await page.getByRole("button", { name: /English/ }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];

  // Barra in alto e passi a sinistra (la fascia verde del telefono non c'è)
  assert.equal(await page.getByRole("link", { name: "Anteprima a schermo intero" }).getAttribute("href"), `/app/inviti/${id}/anteprima?da=giorni`);
  assert.equal(await page.getByRole("link", { name: /^Pubblica/ }).getAttribute("href"), `/app/inviti/${id}/pubblica`);
  assert.equal(await page.getByRole("navigation", { name: "Passi" }).count(), 1);
  await page.getByText("Ogni modifica si vede subito nel telefono a destra.").waitFor();
  assert.equal(await page.getByRole("link", { name: /Avanti:/ }).count(), 0);

  await page.getByRole("link", { name: "Sezioni" }).click();
  await page.getByRole("heading", { level: 1, name: "Cosa raccontare" }).waitFor();
  assert.equal(await page.getByRole("link", { name: "Sezioni" }).getAttribute("aria-current"), "step");
  await page.getByRole("link", { name: /^Giorni\s*, completato$/ }).waitFor();

  // L'anteprima dal vivo mostra l'invito già aperto, nel telefono a destra
  const live = page.getByRole("complementary", { name: "Anteprima dal vivo" });
  await live.waitFor();
  await shown(page).locator("body.is-open").waitFor({ state: "attached" });
  await shown(page).locator("[data-watermark]").first().waitFor({ state: "attached" });
  const box = await page.locator('iframe[data-live-preview="shown"]').boundingBox();
  assert.ok(box.x > 900 && box.width < 390, `telefono a destra: ${JSON.stringify(box)}`);

  // Una modifica si salva e arriva nel telefono, senza ricaricare la pagina
  await page.getByRole("button", { name: /Programma della giornata/ }).click();
  await page.locator('input[data-path$="/items/0/title"]').fill("Rito in giardino");
  await page.getByText(/^Bozza salvata alle \d\d:\d\d$/).waitFor();
  await shown(page).getByText("Rito in giardino").waitFor({ state: "attached" });

  // Il telefono scorre alla sezione aperta
  await page.waitForFunction(() => {
    const win = document.querySelector('iframe[data-live-preview="shown"]')?.contentWindow;
    const el = win?.document.getElementById("schedule");
    return el && Math.abs(el.getBoundingClientRect().top) < 40;
  });

  // Italiano / English
  await live.getByRole("button", { name: "English" }).click();
  await page.waitForFunction(() => document.querySelector('iframe[data-live-preview="shown"]')?.getAttribute("src")?.includes("lang=en"));
  await shown(page).locator("html[lang=en]").waitFor({ state: "attached" });
  assert.equal(await page.locator("iframe").count(), 1, "resta un solo iframe");

  // Indirizzo nella didascalia, quando c'è
  await page.getByRole("link", { name: "Link e PIN" }).click();
  await page.getByRole("button", { name: "Scegliamo questo indirizzo" }).click();
  await page.getByText(/^Anteprima dal vivo · unfoldinvites\.com\/[a-z0-9-]+$/).waitFor();

  assert.deepEqual(problems, []);
  await context.close();
});

test("sul telefono l'anteprima dal vivo non si carica", async () => {
  const { page, context } = await newPage(browser);
  await signIn(page, `desktop-tel-${Date.now()}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Anna");
  await page.getByLabel("Secondo nome").fill("Luca");
  await page.getByLabel("Il giorno del sì").fill("2027-06-12");
  await page.getByLabel("Dove").fill("Como");
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  assert.equal(await page.locator("iframe").count(), 0);
  assert.equal(await page.getByRole("link", { name: "Anteprima a schermo intero" }).isVisible(), false);
  await page.getByRole("link", { name: /Avanti: Sezioni/ }).waitFor();
  await context.close();
});
