// Editor a 6 passi (D4-Editor): Giorni e Sezioni, salvataggio automatico, versione Complete.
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

/** Crea una bozza da "Si comincia" e aspetta l'editor. */
async function createDraft(page, { tier = "Complete", days = "Un giorno" } = {}) {
  await signIn(page, `editor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Elena");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il giorno del sì").fill("2027-07-10");
  await page.getByLabel("Dove").fill("Verona, Valpolicella");
  await page.getByRole("radio", { name: new RegExp(`^${tier}`) }).click();
  if (days !== "Un giorno") await page.getByRole("radio", { name: new RegExp(days) }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/app\/inviti\/[0-9a-f-]{36}\/modifica\/giorni$/);
  return page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
}

const saved = (page) => page.locator('[role="status"][data-status="saved"]').waitFor();

test("Essential: più giorni e sezioni Complete passano dalla schermata Complete", async () => {
  const { page, problems, context } = await newPage(browser);
  await createDraft(page, { tier: "Essential" });
  assert.equal(await page.getByRole("heading", { level: 1 }).innerText(), "I giorni di festa");
  assert.equal(await page.getByRole("link", { name: /Giorni/ }).getAttribute("aria-current"), "step");

  // Due giorni → schermata → resto su Essential
  await page.getByRole("radio", { name: /Due giorni/ }).click();
  await page.getByRole("heading", { name: "Questa scelta è in Complete" }).waitFor();
  await page.getByRole("button", { name: /Resto su Essential ·/ }).click();
  assert.equal(await page.getByRole("radio", { name: "Un giorno", exact: true }).getAttribute("aria-checked"), "true");

  // Sezioni: la galleria (Complete) è spenta; accenderla chiede di passare a Complete
  await page.getByRole("link", { name: /Avanti: Sezioni/ }).click();
  await page.getByRole("heading", { name: "Cosa raccontare" }).waitFor();
  const gallery = page.getByRole("switch", { name: "Mostra la sezione Galleria foto" });
  assert.equal(await gallery.getAttribute("aria-checked"), "false");
  await gallery.click();
  await page.getByRole("button", { name: /Passa a Complete ·/ }).click();
  assert.equal(await page.getByRole("switch", { name: "Mostra la sezione Galleria foto" }).getAttribute("aria-checked"), "true");
  await saved(page);

  // Dopo il ricaricamento: Complete e galleria accesa
  await page.reload();
  assert.equal(await page.getByRole("switch", { name: "Mostra la sezione Galleria foto" }).getAttribute("aria-checked"), "true");
  await page.getByRole("link", { name: /Giorni/ }).click();
  await page.getByRole("radio", { name: /Due giorni/ }).click();
  assert.equal(await page.getByRole("radio", { name: /Due giorni/ }).getAttribute("aria-checked"), "true", "con Complete nessuna schermata");
  assert.deepEqual(problems, []);
  await context.close();
});

test("Sezioni: campi, riordino e copertina si salvano da soli e arrivano nell'anteprima", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await createDraft(page);
  await page.getByRole("link", { name: /Avanti: Sezioni/ }).click();

  // La copertina è fissa: interruttore bloccato, nessuna maniglia
  assert.equal(await page.getByRole("switch", { name: "Mostra la sezione Copertina e countdown" }).isDisabled(), true);

  // Copertina: luogo
  await page.getByRole("button", { name: /Copertina e countdown/ }).click();
  const place = page.getByLabel("Luogo (riga sotto la data)");
  assert.equal(await place.inputValue(), "Verona · Valpolicella");
  await place.fill("Villa Mosconi · Verona");
  await saved(page);

  // Programma: primo momento
  await page.getByRole("button", { name: /Programma della giornata/ }).click();
  const moment = page.locator('input[data-path$="/items/0/title"]');
  await moment.fill("Rito civile");
  await saved(page);

  // Riordino con le frecce: il dress code sale di una posizione
  const order = async () => (await page.locator("ol > li button[aria-expanded]").allInnerTexts()).map((s) => s.split("\n")[0]);
  await page.getByRole("button", { name: /^Dress code/ }).click();
  const before = await order();
  const at = before.indexOf("Dress code");
  await page.getByRole("button", { name: "Sposta su: Dress code" }).click();
  const after = await order();
  assert.equal(after.indexOf("Dress code"), at - 1);
  await saved(page);

  await page.reload();
  assert.deepEqual(await order(), after);
  await page.getByRole("button", { name: /Programma della giornata/ }).click();
  assert.equal(await page.locator('input[data-path$="/items/0/title"]').inputValue(), "Rito civile");

  const preview = await context.newPage();
  await preview.goto(`${BASE}/frame/invito/${id}?open=1`);
  assert.match(await preview.locator(".cover__place").first().innerText(), /Villa Mosconi · Verona/i);
  assert.match(await preview.locator("main").innerText(), /Rito civile/);
  assert.deepEqual(problems, []);
  await context.close();
});

test("Sezioni: tenendo premuta una riga la si trascina (mouse e dito); un tocco breve la apre", async () => {
  const { page, problems, context } = await newPage(browser, { hasTouch: true });
  await createDraft(page);
  await page.getByRole("link", { name: /Avanti: Sezioni/ }).click();
  await page.getByRole("heading", { name: "Cosa raccontare" }).waitFor();
  const order = async () => (await page.locator("ol > li button[aria-expanded]").allInnerTexts()).map((s) => s.split("\n")[0]);
  const row = (name) => page.locator("ol > li button[aria-expanded]", { hasText: name }).first();
  const centre = async (name) => {
    await row(name).scrollIntoViewIfNeeded();
    const b = await row(name).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, h: b.height };
  };

  // Mouse: premuto 700 ms, poi su di una riga → il dress code sale di uno e non si apre
  const before = await order();
  const at = before.indexOf("Dress code");
  const above = before[at - 1];
  await row("Dress code").evaluate((el) => el.scrollIntoView({ block: "center" }));
  const to = await centre(above);
  const from = await centre("Dress code");
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.move(from.x, to.y - 10, { steps: 8 });
  await page.mouse.up();
  const afterMouse = await order();
  assert.equal(afterMouse.indexOf("Dress code"), at - 1);
  assert.equal(await row("Dress code").getAttribute("aria-expanded"), "false", "dopo il trascinamento la riga resta chiusa");
  await saved(page);

  // Un click breve apre ancora la sezione
  await row("Dress code").click();
  assert.equal(await row("Dress code").getAttribute("aria-expanded"), "true");
  await row("Dress code").click();

  // Dito (eventi touch veri): tieni premuto, trascina giù di una riga; la pagina non scorre
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const a = await centre("Dress code");
  const nextName = afterMouse[afterMouse.indexOf("Dress code") + 1];
  const b = await centre(nextName);
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await touch("touchStart", a.x, a.y);
  await page.waitForTimeout(700);
  for (let i = 1; i <= 8; i++) await touch("touchMove", a.x, a.y + ((b.y + 10 - a.y) * i) / 8);
  await touch("touchEnd");
  const afterTouch = await order();
  assert.equal(afterTouch.indexOf("Dress code"), afterTouch.indexOf(nextName) + 1, "col dito il dress code scende di uno");
  assert.equal(await page.evaluate(() => window.scrollY), scrollBefore, "durante il trascinamento la pagina resta ferma");

  // Dito che scorre subito: nessuno spostamento
  const c = await centre("Dress code");
  await touch("touchStart", c.x, c.y);
  for (let i = 1; i <= 6; i++) await touch("touchMove", c.x, c.y - i * 15);
  await touch("touchEnd");
  await page.waitForTimeout(600);
  assert.deepEqual(await order(), afterTouch);
  await saved(page);
  await page.reload();
  assert.deepEqual(await order(), afterTouch);
  assert.deepEqual(problems, []);
  await context.close();
});

test("Complete con tre giorni: una scheda per giorno, aggiunta di una sezione al brunch", async () => {
  const { page, context } = await newPage(browser);
  await createDraft(page, { days: "Tre giorni" });
  await page.getByRole("link", { name: /Avanti: Sezioni/ }).click();
  const tabs = page.getByRole("tablist", { name: "Giorni di festa" }).getByRole("tab");
  await tabs.first().waitFor();
  assert.equal(await tabs.count(), 3);
  assert.match(await tabs.nth(1).innerText(), /il sì/);
  assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");

  await tabs.nth(2).click();
  await page.getByText("Per questo giorno non c'è ancora nessuna sezione.").waitFor();
  await page.getByRole("button", { name: "Aggiungi una sezione" }).click();
  await page.getByRole("button", { name: "Programma della giornata" }).click();
  await page.getByRole("button", { name: /Programma della giornata/ }).first().waitFor();
  await saved(page);
  await page.reload();
  await page.getByRole("tab").nth(2).click();
  assert.equal(await page.getByRole("button", { name: /Programma della giornata/ }).count(), 1);
  await context.close();
});

test("l'editor di un invito altrui non si apre", async () => {
  const { page, context } = await newPage(browser);
  await signIn(page, `estraneo-${Date.now()}@unfold.test`);
  const res = await page.goto(`${BASE}/app/inviti/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/modifica/sezioni`);
  assert.equal(res.status(), 404);
  await context.close();
});
