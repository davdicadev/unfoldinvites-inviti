// Save the Date e 3D Pop-Up inclusi nel Complete (decisione del 28/12/2026): il codice regalo
// si usa anche prima di pubblicare e crea subito le due bozze, compilate con i dati dell'invito.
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

const rand = () => Math.random().toString(36).slice(2, 8).toUpperCase();

async function draft(page, { tier = "Complete", envelope = "Madreperla" } = {}) {
  await signIn(page, `inclusi-${Date.now()}-${rand()}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByRole("radio", { name: new RegExp(envelope) }).click();
  await page.getByLabel("Primo nome").fill("Elena");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il giorno del sì").fill("2027-07-10");
  await page.getByLabel("Dove").fill("Verona");
  await page.getByRole("radio", { name: new RegExp(`^${tier}`) }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  return page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
}

test("Complete: codice usato prima di pubblicare, Save the Date e Pop-Up pronti con i dati dell'invito", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await draft(page);
  await page.goto(`${BASE}/app`);
  const card = page.getByRole("article", { name: "Elena & Tommaso" });
  await card.getByText("Complete · Bozza").waitFor();
  await card.getByRole("heading", { name: "Inclusi nel Complete" }).waitFor();
  assert.equal(await card.getByText("Arriva quando usate il codice regalo").count(), 2);

  const code = `UNFOLD-${rand()}`;
  sql(`insert into gift_codes (code, source, expires_at) values ('${code}', 'waitlist', now() + interval '30 days')`);
  await card.getByRole("link", { name: "Avete un codice regalo? Usatelo ora" }).click();
  await page.waitForURL(`${BASE}/app/inviti/${id}/codice`);
  await page.getByRole("heading", { name: "Sbloccate il vostro invito" }).waitFor();
  await page.getByText("Arrivano subito anche il Save the Date e il 3D Pop-Up").waitFor();
  await page.getByLabel("Codice regalo").fill(code);
  await page.getByText("Invito Completo, in regalo dalla lista d'attesa.").waitFor();
  await page.getByRole("button", { name: "Usa il codice" }).click();
  await page.waitForURL(`${BASE}/app?sbloccato=${id}`);

  await card.getByText("Complete · Sbloccato, da pubblicare").waitFor();
  assert.equal(await card.getByText("Pronto, con i vostri dati").count(), 2);
  assert.equal(sql(`select count(*) from invitations where parent_invitation_id = '${id}' and unlocked_at is not null`), "2");
  assert.equal(sql(`select string_agg(template_id, ',' order by template_id) from invitations where parent_invitation_id = '${id}'`), "madreperla-popup,madreperla-std");
  assert.equal(sql(`select content->'couple'->>'partner1' || ' ' || (content->'event'->>'start')::text from invitations where parent_invitation_id = '${id}' and product = 'save_the_date'`).slice(0, 23), "Elena 2027-07-10T16:00:");
  assert.equal(sql(`select used_at is not null and invitation_id = '${id}' from gift_codes where code = '${code}'`), "t");
  // L'invito resta da pubblicare: il codice non va chiesto di nuovo
  assert.equal(sql(`select published_at is null from invitations where id = '${id}'`), "t");

  // Il Save the Date si modifica come l'invito (giro completo in extra.test.mjs)
  await card.getByRole("link", { name: "Modifica il Save the Date", exact: true }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const std = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  assert.notEqual(std, id);
  await page.getByRole("heading", { name: "Quando e dove" }).waitFor();

  // Nella pagina Pubblica: già sbloccato, nessun codice
  await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
  await page.getByRole("button", { name: "Pubblica il nostro invito" }).waitFor();
  assert.equal(await page.getByLabel("Codice regalo").count(), 0);
  assert.deepEqual(problems, []);
  await context.close();
});

test("Santorini: Save the Date e Pop-Up pronti; Essential sbloccato: riquadro discreto e passaggio a Complete con la differenza", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await draft(page, { envelope: "Santorini" });
  const code = `UNFOLD-${rand()}`;
  sql(`insert into gift_codes (code, source, expires_at) values ('${code}', 'referral', now() + interval '30 days')`);
  await page.goto(`${BASE}/app/inviti/${id}/codice`);
  await page.getByLabel("Codice regalo").fill(code);
  await page.getByText(/^Valido\./).waitFor();
  await page.getByRole("button", { name: "Usa il codice" }).click();
  await page.waitForURL(/\/app\?sbloccato=/);
  const card = page.getByRole("article", { name: "Elena & Tommaso" });
  assert.equal(await card.getByText("In arrivo per questa collezione").count(), 0);
  assert.equal(sql(`select string_agg(template_id, ',' order by template_id) from invitations where parent_invitation_id = '${id}'`), "santorini-popup,santorini-std");
  // Il Pop-Up: la cartolina si apre, si richiude al tocco e "Rivedi" la riapre
  const popup = sql(`select id from invitations where parent_invitation_id = '${id}' and template_id = 'santorini-popup'`);
  await page.goto(`${BASE}/frame/invito/${popup}`);
  const pop = page.locator(".pop");
  await page.getByRole("button", { name: /Elena & Tommaso/ }).click();
  await page.locator('.pop[data-state="open"]').waitFor();
  assert.match(await pop.locator(".pop__names").innerText(), /Elena & Tommaso/);
  await page.getByRole("button", { name: "Rivedi" }).click();
  await page.locator('.pop[data-state="closing"]').waitFor();
  await page.locator('.pop[data-state="open"]').waitFor();
  await page.getByRole("button", { name: "Richiudi la cartolina" }).click();
  await page.locator('.pop[data-state="closed"]').waitFor();
  await context.close();

  const other = await newPage(browser);
  const essential = await draft(other.page, { tier: "Essential" });
  const code2 = `UNFOLD-${rand()}`;
  sql(`insert into gift_codes (code, tier, source, expires_at) values ('${code2}', 'essential', 'partner', now() + interval '30 days')`);
  await other.page.goto(`${BASE}/app/inviti/${essential}/codice`);
  await other.page.getByText("Invito Essential: il Save the Date e il 3D Pop-Up si aggiungono a parte").waitFor();
  await other.page.getByLabel("Codice regalo").fill(code2);
  await other.page.getByText(/^Valido\./).waitFor();
  await other.page.getByRole("button", { name: "Usa il codice" }).click();
  await other.page.waitForURL(/\/app\?sbloccato=/);
  const card2 = other.page.getByRole("article", { name: "Elena & Tommaso" });
  await card2.getByRole("heading", { name: "Si aggiungono a parte" }).waitFor();
  assert.equal(await card2.getByText("Presto disponibile a parte").count(), 2);
  assert.equal(sql(`select count(*) from invitations where parent_invitation_id = '${essential}'`), "0");
  // Essential sbloccato: nell'editor non si cambia versione gratis, si passa pagando la differenza
  const p2 = other.page;
  await p2.goto(`${BASE}/app/inviti/${essential}/modifica/giorni`);
  const upsell = p2.getByRole("complementary", { name: "Versione Complete" });
  await upsell.getByText(/Volete di più\? Con Complete/).waitFor();
  await p2.getByRole("radio", { name: /Due giorni/ }).click();
  await p2.getByText(/passando a Complete pagate solo la differenza, 60/).waitFor();
  assert.equal(await p2.getByRole("button", { name: /Passa a Complete/ }).count(), 0);
  await p2.getByRole("button", { name: "Torna all'invito" }).click();
  assert.equal(await p2.getByRole("radio", { name: "Un giorno", exact: true }).getAttribute("aria-checked"), "true");
  assert.equal(sql(`select tier from invitations where id = '${essential}'`), "essential");

  // Il riquadro si chiude e non torna nella stessa sessione
  await upsell.getByRole("button", { name: "Chiudi la proposta" }).click();
  await upsell.waitFor({ state: "detached" });
  await p2.reload();
  await p2.getByRole("heading", { level: 1 }).waitFor();
  assert.equal(await upsell.count(), 0);

  // Pagina "Passate a Complete": un codice Essential non basta, uno Complete sì
  await p2.goto(`${BASE}/app/inviti/${essential}/complete`);
  await p2.getByRole("heading", { name: /Il vostro invito, al completo/ }).waitFor();
  await p2.getByText("Save the Date e 3D Pop-Up con lo stesso design, inclusi").waitFor();
  const ess = `UNFOLD-${rand()}`;
  const com = `UNFOLD-${rand()}`;
  sql(`insert into gift_codes (code, tier, source, expires_at) values ('${ess}', 'essential', 'partner', now() + interval '30 days'), ('${com}', 'complete', 'waitlist', now() + interval '30 days')`);
  await p2.getByLabel("Codice regalo").fill(ess);
  await p2.getByText("Questo codice vale per un invito Essential: per passare a Complete serve un codice Complete.").waitFor();
  await p2.getByLabel("Codice regalo").fill(com);
  await p2.getByText("Codice Complete: il vostro invito passa a Complete.").waitFor();
  await p2.getByRole("button", { name: /Passate a Complete · 60/ }).click();
  await p2.getByRole("heading", { name: "Ora siete Complete" }).waitFor();
  assert.equal(sql(`select tier from invitations where id = '${essential}'`), "complete");
  assert.equal(sql(`select count(*) from invitations where parent_invitation_id = '${essential}'`), "2");
  assert.equal(sql(`select used_at is not null from gift_codes where code = '${com}'`), "t");
  assert.equal(sql(`select used_at is null from gift_codes where code = '${ess}'`), "t");
  // Ora Complete: niente più riquadro, e i due giorni si scelgono liberamente
  await p2.getByRole("link", { name: "Aggiungete le sezioni" }).click();
  await p2.waitForURL(/\/modifica\/sezioni$/);
  await p2.goto(`${BASE}/app/inviti/${essential}/modifica/giorni`);
  await p2.getByRole("radio", { name: /Due giorni/ }).click();
  await p2.getByRole("radio", { name: /Due giorni/ }).and(p2.locator('[aria-checked="true"]')).waitFor();
  assert.equal(await upsell.count(), 0);
  await p2.goto(`${BASE}/app/inviti/${essential}/complete`);
  await p2.waitForURL(/\/modifica\/giorni$/);
  assert.deepEqual(problems, []);
  assert.deepEqual(other.problems, []);
  await other.context.close();
});
