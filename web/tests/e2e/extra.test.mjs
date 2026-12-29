// Save the Date e 3D Pop-Up inclusi: si modificano, si pubblicano e seguono il cambio busta.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { BASE, chromium, newPage, sql } from "./helpers.mjs";
import { publishInvite, serveInvites } from "./inviti.mjs";

let browser, invites;
before(async () => {
  invites = await serveInvites(54393);
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  invites?.close();
});

const child = (id, product) => sql(`select id from invitations where parent_invitation_id = '${id}' and product = '${product}'`);

test("Save the Date: data, ora e luogo, cambio busta, indirizzo suo, pubblicazione", async () => {
  const { page, problems, context } = await newPage(browser);
  const { id, slug } = await publishInvite(page, "Madreperla", /^(1|Un)/);
  await page.goto(`${BASE}/app/inviti`);
  await page.getByRole("link", { name: "Modifica il Save the Date", exact: true }).click();
  await page.getByRole("heading", { name: "Quando e dove" }).waitFor();
  const std = child(id, "save_the_date");
  assert.equal(await page.getByRole("radio").count(), 0, "un giorno solo");
  await page.getByLabel("Data", { exact: true }).fill("2027-10-03");
  await page.getByLabel("Ora", { exact: true }).fill("11:30");
  await page.getByLabel(/^Luogo/).fill("Rocca di Spoleto");
  await page.locator('[data-status="saved"]').waitFor();
  if (process.env.SHOT) await page.screenshot({ path: path.join(process.env.SHOT, "extra-quando.png"), fullPage: true });
  assert.equal(sql(`select content->'event'->>'start' || ' ' || event_date from invitations where id = '${std}'`), "2027-10-03T11:30:00+02:00 2027-10-03");

  // Cambio busta: anche Save the Date e Pop-Up passano a Santorini, con le loro modifiche
  await page.goto(`${BASE}/app/inviti/${id}/busta`);
  await page.getByRole("radio", { name: /Santorini/ }).click();
  await page.getByRole("button", { name: "Cambia busta" }).click();
  await page.getByText(/ora il vostro invito è Santorini/).waitFor();
  assert.equal(child(id, "save_the_date"), std);
  assert.equal(sql(`select template_id || ' ' || (content->'event'->>'place') from invitations where id = '${std}'`), "santorini-std Rocca di Spoleto");
  assert.equal(sql(`select template_id from invitations where parent_invitation_id = '${id}' and product = 'save_the_date_popup'`), "santorini-popup");

  // L'indirizzo proposto non è quello dell'invito
  await page.goto(`${BASE}/app/inviti/${std}/modifica/link`);
  const field = page.locator('input[value^="save-the-date-nora"], input[value^="save-the-date-elia"]').first();
  await field.waitFor();
  const own = `save-the-date-${slug}`;
  sql(`update invitations set slug = '${own}' where id = '${std}'`);
  await page.goto(`${BASE}/app/inviti/${std}/anteprima`);
  await page.getByRole("link", { name: /Mi piace, pubblica/ }).click();
  await page.getByText(/Il Save the Date è compreso nel vostro Complete/).waitFor();
  await page.getByRole("button", { name: "Pubblica il Save the Date" }).click();
  await page.waitForURL(`${BASE}/app/inviti/${std}/pubblicato`);
  await page.getByText("Il vostro Save the Date è online", { exact: false }).waitFor();
  assert.equal(await page.getByRole("link", { name: "Ospiti e risposte" }).count(), 0);
  if (process.env.SHOT) await page.screenshot({ path: path.join(process.env.SHOT, "extra-pubblicato.png"), fullPage: true });

  const guest = await newPage(browser);
  await guest.page.goto(`${invites.origin}/${own}`);
  await guest.page.waitForFunction(() => document.documentElement.classList.contains("is-ready"));
  assert.match(await guest.page.content(), /Rocca di Spoleto/);
  if (process.env.SHOT) await guest.page.screenshot({ path: path.join(process.env.SHOT, "extra-porta.png") });
  await guest.page.getByRole("button", { name: /Apri il Save the Date/ }).click();
  await guest.page.locator("[data-section=countdown]").waitFor();
  await guest.page.waitForTimeout(4500);
  if (process.env.SHOT) await guest.page.screenshot({ path: path.join(process.env.SHOT, "extra-santorini.png"), fullPage: true });
  assert.equal(await guest.page.locator("[data-section=rsvp]").count(), 0);
  assert.deepEqual(guest.problems, []);
  assert.deepEqual(problems, []);
  await guest.context.close();
  await context.close();
});

test("3D Pop-Up: online con il suo biglietto", async () => {
  const { page, problems, context } = await newPage(browser);
  const { id, slug } = await publishInvite(page, "Zagara", /^(1|Un)/);
  // Alla prima visita i due prodotti nascono e si vedono subito
  await page.goto(`${BASE}/app/inviti`);
  await page.getByRole("link", { name: "Modifica il Save the Date 3D Pop-Up" }).waitFor();
  const popup = child(id, "save_the_date_popup");
  const own = `pop-up-${slug}`;
  sql(`update invitations set slug = '${own}' where id = '${popup}'`);
  await page.goto(`${BASE}/app/inviti/${popup}/pubblica`);
  await page.getByRole("button", { name: "Pubblica il 3D Pop-Up" }).click();
  await page.waitForURL(`${BASE}/app/inviti/${popup}/pubblicato`);
  const guest = await newPage(browser);
  await guest.page.goto(`${invites.origin}/${own}`);
  await guest.page.getByRole("button", { name: /Apri il biglietto/ }).first().waitFor();
  assert.deepEqual(guest.problems, []);
  assert.deepEqual(problems, []);
  await guest.context.close();
  await context.close();
});
