// Passo Link: indirizzo unfoldinvites.com/<slug>, proposte dai nomi, parole riservate, già presi.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { BASE, chromium, newPage, signIn, sql } from "./helpers.mjs";

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
});

const letters = () => Array.from({ length: 5 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("");

test("scelgo l'indirizzo tra le proposte; riservati e già presi non passano; l'editor continua a salvare", async () => {
  const { page, problems } = await newPage(browser);
  const p2 = `Teò${letters()}`;
  const s2 = p2.toLowerCase().replace("ò", "o");
  await signIn(page, `link-${Date.now()}-${letters()}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Ada");
  await page.getByLabel("Secondo nome").fill(p2);
  await page.getByLabel("Il giorno del sì").fill("2027-09-18");
  await page.getByLabel("Dove").fill("Lecce");
  await page.getByRole("radio", { name: /^Complete/ }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  await page.goto(`${BASE}/app/inviti/${id}/modifica/link`);
  await page.getByRole("heading", { level: 1, name: "Il vostro indirizzo" }).waitFor();

  // Senza indirizzo: la prima proposta libera è già nel campo, da confermare
  const field = page.getByLabel("Indirizzo dell'invito, dopo unfoldinvites.com/");
  await page.getByText("Da scegliere").waitFor();
  await page.waitForFunction((v) => document.querySelector("#link-slug")?.value === v, `ada-e-${s2}`);
  await page.getByText("Libero: può essere vostro").waitFor();
  assert.equal(sql(`select coalesce(slug, 'null') from invitations where id = '${id}'`), "null", "proporre non vuol dire tenere");

  // Spazi, maiuscole e accenti si sistemano mentre si scrive
  await field.fill("");
  await field.pressSequentially("Ciao Mondò ");
  assert.equal(await field.inputValue(), "ciao-mondo-");
  await field.blur();
  assert.equal(await field.inputValue(), "ciao-mondo");

  const save = page.getByRole("button", { name: "Scegliamo questo indirizzo" });
  await field.fill("admin");
  await page.getByText("Questa parola è riservata: provatene un'altra").waitFor();
  assert.ok(await save.isDisabled());
  await field.fill("chiara-e-luca");
  await page.getByText("Già scelto da un'altra coppia: provatene un altro").waitFor();
  assert.ok(await save.isDisabled());
  await field.fill("ab");
  await page.getByText("Almeno 3 caratteri").waitFor();

  // Proposte dai nomi: scelgo la seconda
  await page.getByRole("button", { name: `${s2}-e-ada`, exact: true }).click();
  assert.equal(await field.inputValue(), `${s2}-e-ada`);
  await page.getByText("Libero: può essere vostro").waitFor();
  await save.click();
  await page.getByText("Fatto: l'indirizzo è vostro.").waitFor();
  await page.getByText(`unfoldinvites.com/${s2}-e-ada`, { exact: true }).waitFor();
  assert.equal(sql(`select slug from invitations where id = '${id}'`), `${s2}-e-ada`);

  // L'editor continua a salvare dopo il cambio d'indirizzo (stessa versione, nessun conflitto)
  await page.getByRole("link", { name: /^Lingue/ }).click();
  await page.getByRole("heading", { level: 1, name: "Italiano e inglese" }).waitFor();
  await page.getByRole("button", { name: /Inglese/ }).click();
  await page.locator('[role="status"][data-status="saved"]').waitFor();
  assert.equal(sql(`select languages::text from invitations where id = '${id}'`), "{it,en}");

  // Dopo il ricaricamento l'indirizzo è tenuto per loro
  await page.goto(`${BASE}/app/inviti/${id}/modifica/link`);
  await page.getByText("Tenuto per voi").waitFor();
  assert.equal(await field.inputValue(), `${s2}-e-ada`);
  await page.getByText("È il vostro indirizzo").waitFor();
  assert.ok(await page.getByRole("button", { name: "Cambia indirizzo" }).isDisabled());

  assert.deepEqual(problems, []);
});
