// D4-Anteprima: invito a schermo intero nella cornice del telefono, filigrana, IT/EN,
// "Invia a me" (solo al proprio indirizzo, al massimo 5 l'ora), Modifica e Pubblica.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { BASE, MAILPIT, chromium, newPage, signIn, sql } from "./helpers.mjs";

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
});

async function previewMail(to) {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}" subject:anteprima`)}`);
    const { messages = [] } = await res.json();
    if (messages[0]) return (await fetch(`${MAILPIT}/api/v1/message/${messages[0].ID}`)).json();
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`nessuna anteprima per ${to}`);
}

test("anteprima a schermo intero: filigrana, IT/EN, Invia a me, Modifica e Pubblica", async () => {
  const { page, problems, context } = await newPage(browser);
  const email = `anteprima-${Date.now()}@unfold.test`;
  await signIn(page, email, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Sara");
  await page.getByLabel("Secondo nome").fill("Davide");
  await page.getByLabel("Il giorno del sì").fill("2027-09-04");
  await page.getByLabel("Dove").fill("Ravello");
  await page.getByRole("radio", { name: /^Complete/ }).click();
  await page.getByRole("button", { name: /English/ }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];

  // Dal passo Sezioni, "Anteprima" apre la pagina nella stessa scheda
  await page.goto(`${BASE}/app/inviti/${id}/modifica/sezioni`);
  await page.getByRole("link", { name: "Anteprima" }).click();
  await page.waitForURL(`${BASE}/app/inviti/${id}/anteprima?da=sezioni`);
  await page.getByRole("heading", { level: 1, name: "Anteprima" }).waitFor();
  await page.getByText("Così la vedranno i vostri ospiti.", { exact: false }).waitFor();

  // L'invito è dentro la cornice, rimpicciolito, con la filigrana
  const iframe = page.locator("iframe");
  const frame = page.frameLocator("iframe");
  await frame.locator("[data-watermark]").first().waitFor({ state: "attached" });
  assert.equal(await frame.locator("html").getAttribute("lang"), "it");
  const box = await iframe.boundingBox();
  assert.ok(box.width < 390 && box.width > 200, `larghezza nella cornice: ${box.width}`);
  assert.match(await iframe.evaluate((el) => getComputedStyle(el).transform), /^matrix\(0\.\d+/);

  // IT/EN
  const en = page.getByRole("button", { name: "EN" });
  await en.click();
  assert.equal(await en.getAttribute("aria-pressed"), "true");
  await page.waitForFunction(() => document.querySelector("iframe")?.getAttribute("src")?.endsWith("lang=en"));
  await page.frameLocator("iframe").locator("html[lang=en]").waitFor({ state: "attached" });

  // Invia a me: arriva un'email al proprio indirizzo con il link all'anteprima
  await page.getByRole("button", { name: "Invia a me" }).click();
  await page.getByText(`Fatto: l'abbiamo mandata a ${email}. Apritela dal telefono.`).waitFor();
  const mail = await previewMail(email);
  assert.match(mail.Subject, /L'anteprima del vostro invito · Sara & Davide/);
  assert.ok(mail.Text.includes(`http://localhost:3000/app/inviti/${id}/anteprima`));
  assert.ok(mail.HTML.includes(`href="http://localhost:3000/app/inviti/${id}/anteprima"`));

  // Al massimo 5 l'ora
  sql(`insert into email_log (user_id, kind, invitation_id) select owner_id, 'preview', id from invitations, generate_series(1, 4) where id = '${id}'`);
  await page.getByRole("button", { name: "Invia a me" }).click();
  await page.getByText("Ve l'abbiamo già mandata più volte: riprovate tra un'ora.").waitFor();

  // Pubblica (per ora una pagina provvisoria) e ritorno all'editor
  await page.getByRole("link", { name: /Mi piace, pubblica/ }).click();
  await page.getByRole("heading", { level: 1, name: "Quasi pronti" }).waitFor();
  await page.getByRole("link", { name: /Torna all'anteprima/ }).click();
  await page.getByRole("link", { name: /Modifica/ }).click();
  await page.waitForURL(`${BASE}/app/inviti/${id}/modifica/giorni`);

  assert.deepEqual(problems, []);
  await context.close();
});

test("l'anteprima di un invito altrui non si apre, nemmeno dal link dell'email", async () => {
  const { page, context } = await newPage(browser);
  await signIn(page, `curioso-anteprima-${Date.now()}@unfold.test`);
  const res = await page.goto(`${BASE}/app/inviti/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/anteprima`);
  assert.equal(res.status(), 404);
  await context.close();
});
