// Viaggio e alloggi: l'icona si sceglie da un menu con le anteprime (20 icone e "senza icona").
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

test("icone: menu con 21 anteprime, scelta con mouse e tastiera, arriva nell'anteprima", async () => {
  const { page, problems, context } = await newPage(browser);
  await signIn(page, `icone-${Date.now()}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Elena");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il giorno del sì").fill("2027-07-10");
  await page.getByLabel("Dove").fill("Verona");
  await page.getByRole("radio", { name: /^Complete/ }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  await page.goto(`${BASE}/app/inviti/${id}/modifica/sezioni`);

  await page.locator("ol > li button[aria-expanded]", { hasText: "Viaggio e alloggi" }).first().click();
  const trigger = page.getByRole("button", { name: /^Icona/ }).first();
  await trigger.click();
  const menu = page.getByRole("radiogroup", { name: "Icona" });
  assert.equal(await menu.getByRole("radio").count(), 21);
  assert.equal(await menu.locator("svg").count(), 21, "ogni voce ha la sua anteprima");

  // Con il mouse
  await menu.getByRole("radio", { name: "Aereo" }).click();
  await menu.waitFor({ state: "detached" });
  assert.match(await trigger.innerText(), /Aereo/);

  // Con la tastiera: freccia a destra (Treno) e Invio
  await trigger.click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await menu.waitFor({ state: "detached" });
  assert.match(await trigger.innerText(), /Treno/);
  // Esc chiude e torna all'icona di prima
  await trigger.click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "detached" });
  assert.match(await trigger.innerText(), /Treno/);
  await page.locator('[role="status"][data-status="saved"]').waitFor();

  const preview = await context.newPage();
  await preview.goto(`${BASE}/frame/invito/${id}?open=1`);
  assert.ok((await preview.locator('[data-section="travel"] use[href="#i-train"]').count()) >= 1, "il treno è nell'invito");
  assert.ok((await preview.locator("#i-train").count()) === 1, "il simbolo è nello sprite");
  assert.deepEqual(problems, []);
  await context.close();
});
