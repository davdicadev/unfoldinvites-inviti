// Primo test del titolare (29/12/2026): testi d'esempio in grigio, ritaglio delle foto, sezioni che
// si aprono senza far saltare la pagina, PIN nell'editor, zona rossa per eliminare l'account.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { BASE, chromium, newPage, signIn, sql } from "./helpers.mjs";

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

const saved = (page) => page.locator('[role="status"][data-status="saved"]').waitFor({ state: "attached" });
const shot = (page, name) => process.env.SHOT && page.screenshot({ path: `${process.env.SHOT}/${name}.png` });
const row = (page, name) => page.locator("ol > li button[aria-expanded]", { hasText: name }).first();
const content = (id) => JSON.parse(sql(`select content from invitations where id = '${id}'`));

async function draft(page) {
  await signIn(page, `esempi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Elena");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il giorno del sì").fill("2027-07-10");
  await page.getByLabel("Dove").fill("Verona, Valpolicella");
  await page.getByRole("radio", { name: /^Complete/ }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  await page.goto(`${BASE}/app/inviti/${id}/modifica/sezioni`);
  return id;
}

test("da computer: esempi in grigio, ritaglio e pagina ferma quando si apre una sezione", async () => {
  const { page, problems, context } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
  const id = await draft(page);

  // Testi d'esempio: campo vuoto con il suggerimento; si scrive senza cancellare.
  await row(page, "La nostra storia").click();
  const text = page.locator('[data-path$="/text"]').first();
  assert.equal(await text.inputValue(), "");
  assert.ok((await text.getAttribute("placeholder")).length > 20);
  await text.pressSequentially("Ci siamo visti in biblioteca.");
  assert.equal(await text.inputValue(), "Ci siamo visti in biblioteca.");
  await saved(page);

  // Ritaglio di una foto d'esempio
  await page.getByRole("button", { name: "Ritaglia la foto 1" }).click();
  const dialog = page.getByRole("dialog", { name: "Posizionate la foto" });
  await dialog.getByLabel("Ingrandimento").fill("2");
  const area = dialog.getByRole("group");
  const box = await area.boundingBox();
  assert.ok(Math.abs(box.width / box.height - 212 / 276) < 0.02, "la cornice ha le proporzioni del design");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 30, { steps: 4 });
  await page.mouse.up();
  await area.press("ArrowDown");
  await shot(page, "ritaglio");
  await dialog.getByRole("button", { name: "Usa così" }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.waitForTimeout(1500);
  await saved(page);
  const crop = content(id).sections.find((s) => s.type === "story").photos[0].crop;
  assert.equal(crop.zoom, 2);
  assert.ok(crop.x < 50 && crop.x > 0 && crop.y < 50, JSON.stringify(crop));
  await shot(page, "storia-editor");

  // Aprire una sezione più in basso non sposta la riga toccata
  for (const name of ["Dress code", "Viaggio", "Domande", "La nostra storia", "Dress code"]) {
    const r = row(page, name);
    if (!(await r.count())) continue;
    await r.evaluate((el) => el.scrollIntoView({ block: "center" })); // non sotto la barra in alto
    const top = (await r.boundingBox()).y;
    await r.click();
    await page.waitForTimeout(150);
    const now = (await r.boundingBox()).y;
    const y = await page.evaluate(() => window.scrollY);
    assert.ok(Math.abs(now - top) < 3 || y === 0, `${name}: da ${top} a ${now}`);
  }

  // Pubblica: avviso con le sezioni ancora d'esempio
  await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
  const notice = page.getByText("Ci sono ancora contenuti d'esempio.");
  await notice.waitFor();
  await shot(page, "pubblica-esempi");
  assert.deepEqual(problems, []);
  await context.close();
});

test("il PIN si accende nell'editor senza conflitti con la bozza", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await draft(page);
  await page.goto(`${BASE}/app/inviti/${id}/modifica/link`);
  await page.getByRole("heading", { name: "PIN per aprire l'invito" }).waitFor();
  const before = sql(`select coalesce(pin_version::text, '-') from invitations where id = '${id}'`);
  await page.getByRole("switch").click();
  await page.locator("text=/^\\d{4}$/").waitFor();
  assert.notEqual(sql(`select coalesce(pin_version::text, '-') from invitations where id = '${id}'`), before);
  await shot(page, "link-pin");
  // La bozza si salva ancora: la versione è quella nuova
  await page.goto(`${BASE}/app/inviti/${id}/modifica/sezioni`);
  await row(page, "La nostra storia").click();
  await page.locator('[data-path$="/text"]').first().fill("Dopo il PIN.");
  await page.waitForTimeout(1500);
  await saved(page);
  assert.match(JSON.stringify(content(id)), /Dopo il PIN\./);
  assert.deepEqual(problems, []);
  await context.close();
});

test("eliminare l'account è in rosso, con l'avviso", async () => {
  const { page, context } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
  await signIn(page, `rosso-${Date.now()}@unfold.test`, "/app/aiuto");
  const zone = page.getByRole("region", { name: /eliminare l'account/i });
  await zone.getByText("non si può annullare").waitFor();
  await zone.scrollIntoViewIfNeeded();
  await shot(page, "aiuto-rosso");
  await zone.getByRole("link").click();
  await page.waitForURL(/\/app\/aiuto\/account$/);
  await context.close();
});
