// Dress code: colore in esadecimale o quadricromia; pallini nell'invito accesi o spenti.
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

test("dress code: esadecimale, quadricromia e colori senza pallini", async () => {
  const { page, problems, context } = await newPage(browser);
  await signIn(page, `dress-${Date.now()}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Elena");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il giorno del sì").fill("2027-07-10");
  await page.getByLabel("Dove").fill("Verona");
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  await page.goto(`${BASE}/app/inviti/${id}/modifica/sezioni`);
  await page.locator("ol > li button[aria-expanded]", { hasText: "Dress code" }).first().click();

  const color = page.getByRole("group", { name: /^Colore/ }).first();
  const hex = color.getByLabel("Esadecimale");

  // Esadecimale corto, senza #
  await hex.fill("fa0");
  await hex.blur();
  assert.equal(await hex.inputValue(), "#FFAA00");
  assert.equal(await color.getByLabel("Magenta").inputValue(), "33");
  // Non valido: messaggio, il colore resta quello di prima
  await hex.fill("verde");
  await color.getByText("Scrivete un colore come #4F6B5A.").waitFor();
  await hex.blur();
  assert.equal(await hex.inputValue(), "#FFAA00");

  // Quadricromia: rosso pieno
  await color.getByLabel("Ciano").fill("0");
  await color.getByLabel("Magenta").fill("100");
  await color.getByLabel("Giallo").fill("100");
  await color.getByLabel("Nero").fill("0");
  assert.equal(await hex.inputValue(), "#FF0000");
  await saved(page);

  const preview = await context.newPage();
  await preview.goto(`${BASE}/frame/invito/${id}?open=1`);
  const chips = preview.locator('[data-section="dresscode"] .swatch__chip');
  assert.ok((await chips.count()) >= 1);
  assert.match(await chips.first().getAttribute("style"), /#FF0000/i);

  // Pallini spenti: nell'invito restano i nomi
  const toggle = page.getByRole("switch", { name: "Mostra i colori nell'invito" });
  assert.equal(await toggle.getAttribute("aria-checked"), "true", "acceso di default");
  await toggle.click();
  await saved(page);
  await preview.reload();
  assert.equal(await preview.locator('[data-section="dresscode"] .swatch__chip').count(), 0);
  assert.ok((await preview.locator('[data-section="dresscode"] .swatches--names .swatch__name').count()) >= 1);
  assert.deepEqual(problems, []);
  await context.close();
});
