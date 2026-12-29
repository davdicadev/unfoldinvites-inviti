// Fase 3: cambio busta, link regalo, lista d'attesa e parere.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { BASE, chromium, newPage, sql } from "./helpers.mjs";
import { publishInvite, serveInvites, STORE } from "./inviti.mjs";

let browser, invites;
before(async () => {
  invites = await serveInvites(54395);
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  invites?.close();
});

test("dopo la pubblicazione: cambio busta, link regalo e parere", async () => {
  const { page, problems, context } = await newPage(browser);
  const { id, slug } = await publishInvite(page, "Madreperla", /^(1|Un)/);
  const notice = async () => JSON.parse(await readFile(path.join(STORE, `n/${id}.json`), "utf8"));
  assert.match((await notice()).to[0].email, /@unfold\.test$/);

  // Link regalo: da computer il messaggio si copia
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate(() => Object.defineProperty(navigator, "share", { value: undefined, configurable: true }));
  await page.getByRole("button", { name: "Condividi il link regalo" }).click();
  await page.getByText("Messaggio copiato").waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /\?ref=[a-z0-9]{4,20}$/);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/regalo.png`, fullPage: true });

  // Cambio busta: stesso link, nuova collezione dopo "Ripubblica"
  await page.goto(`${BASE}/app`);
  await page.getByRole("link", { name: /Cambia busta gratis fino al/ }).click();
  await page.getByRole("radio", { name: /Zagara/ }).click();
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/busta.png`, fullPage: true });
  await page.getByRole("button", { name: "Cambia busta" }).click();
  await page.getByText(/ora il vostro invito è Zagara/).waitFor();
  const online = async () => (await fetch(`${invites.origin}/${slug}`)).text();
  assert.match(await online(), /\/t\/madreperla\//);
  await page.getByRole("link", { name: "Ripubblica" }).click();
  await page.getByRole("button", { name: "Ripubblica l'invito" }).click();
  await page.waitForURL(/\/pubblicato$/);
  assert.match(await online(), /\/t\/zagara\//);

  // Avvisi via email: si spengono
  await page.goto(`${BASE}/app/inviti/${id}/ospiti`);
  await page.getByRole("switch", { name: "Avvisi via email" }).click();
  await page.locator('[role="switch"][aria-checked="false"]').waitFor();
  assert.deepEqual(await notice(), { off: true });

  // Dopo 7 giorni il cambio non c'è più
  sql(`update invitations set published_at = now() - interval '8 days' where id = '${id}'`);
  await page.goto(`${BASE}/app`);
  assert.equal(await page.getByRole("link", { name: /Cambia busta/ }).count(), 0);

  // Parere, solo con il consenso
  await page.getByRole("link", { name: "Lascia un parere" }).click();
  await page.getByLabel("Il vostro parere").fill("Bellissimo, la nonna lo ha aperto tre volte.");
  await page.getByRole("button", { name: "Invia il parere" }).click();
  await page.getByText("serve il vostro consenso").waitFor();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Invia il parere" }).click();
  await page.getByText(/Abbiamo ricevuto il vostro parere/).waitFor();
  await page.reload();
  await page.getByText(/Abbiamo ricevuto il vostro parere/).waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});
