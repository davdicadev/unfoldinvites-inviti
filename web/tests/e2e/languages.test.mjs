// Passo Lingue: inglese a mano sempre; traduzione automatica solo dopo l'acquisto, fino a 10 volte.
// La traduzione usa un finto servizio Claude locale: avviare l'app con
//   ANTHROPIC_API_KEY=test-e2e ANTHROPIC_BASE_URL=http://127.0.0.1:54399 npx next start
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { BASE, chromium, newPage, signIn, sql } from "./helpers.mjs";

let browser;
let fake;
const calls = [];
let mode = "ok";

before(async () => {
  browser = await chromium.launch();
  fake = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const json = JSON.parse(body || "{}");
      calls.push({ url: req.url, headers: req.headers, body: json });
      const items = JSON.parse(json.messages?.[0]?.content ?? "{}").items ?? [];
      const reply = (content, stop_reason) =>
        res.writeHead(200, { "content-type": "application/json" }).end(
          JSON.stringify({ id: "msg_test", type: "message", role: "assistant", model: json.model, content, stop_reason, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 } }),
        );
      if (mode === "refuse") return reply([], "refusal");
      reply([{ type: "text", text: JSON.stringify({ translations: items.map((i) => ({ id: i.id, text: `EN: ${i.text}` })) }) }], "end_turn");
    });
  });
  await new Promise((r) => fake.listen(54399, "127.0.0.1", r));
});
after(async () => {
  await browser?.close();
  fake.closeAllConnections(); // l'app tiene aperte le connessioni: senza, close() aspetta
  await new Promise((r) => fake.close(r));
});

const saved = (page) => page.locator('[role="status"][data-status="saved"]').waitFor();

async function draftOnLanguages(page) {
  await signIn(page, `lingue-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Elena");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il giorno del sì").fill("2027-07-10");
  await page.getByLabel("Dove").fill("Verona");
  await page.getByRole("radio", { name: /^Complete/ }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  await page.goto(`${BASE}/app/inviti/${id}/modifica/lingue`);
  await page.getByRole("heading", { level: 1, name: "Italiano e inglese" }).waitFor();
  return id;
}

test("bozza: l'inglese si scrive a mano; la traduzione automatica arriva dopo l'acquisto", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await draftOnLanguages(page);
  const english = page.getByRole("button", { name: /Inglese/ });
  assert.equal(await english.getAttribute("aria-pressed"), "false");
  await english.click();
  assert.equal(await english.getAttribute("aria-pressed"), "true");

  // Comunicazione chiara: dopo l'acquisto, fino a 10 volte; nessun pulsante per ora
  const auto = page.locator("section", { has: page.getByRole("heading", { name: "Traduzione automatica" }) });
  await auto.getByText("Dopo l'acquisto", { exact: true }).waitFor();
  assert.match(await auto.innerText(), /fino a 10 volte/);
  assert.equal(await page.getByRole("button", { name: "Traduci in automatico" }).count(), 0);

  // Scelta ben visibile prima dell'acquisto: si salva e non consuma traduzioni
  const choice = page.getByRole("switch", { name: "Traducete voi l'invito dopo l'acquisto" });
  assert.equal(await choice.getAttribute("aria-checked"), "false");
  await choice.click();
  await auto.getByText(/^Fatto: appena acquistate l'invito lo traduciamo/).waitFor();
  await page.getByText("Potete lasciare vuoti i testi in inglese").waitFor();
  for (let i = 0; i < 50; i++) {
    const saved = sql(`select (languages @> '{en}')::text || '/' || coalesce((select wanted::text from invitation_translations where invitation_id = '${id}'), 'none') from invitations where id = '${id}'`);
    if (saved === "true/true") break;
    await page.waitForTimeout(200);
  }
  await page.reload();
  assert.equal(await page.getByRole("switch", { name: "Traducete voi l'invito dopo l'acquisto" }).getAttribute("aria-checked"), "true");
  assert.equal(sql(`select wanted::text || '/' || used from invitation_translations where invitation_id = '${id}'`), "true/0");

  // A mano: il primo testo da tradurre
  const first = page.getByLabel(/^In inglese:/).first();
  await first.fill("Welcome to our wedding");
  await saved(page);
  await page.reload();
  await page.getByRole("tab", { name: /Tutti/ }).click();
  assert.equal(await page.getByLabel(/^In inglese:/).first().inputValue(), "Welcome to our wedding");

  const preview = await context.newPage();
  await preview.goto(`${BASE}/frame/invito/${id}?lang=en`);
  assert.match(await preview.content(), /Welcome to our wedding/);
  await preview.goto(`${BASE}/frame/invito/${id}?lang=it`);
  assert.doesNotMatch(await preview.content(), /Welcome to our wedding/);

  // Togliere l'inglese chiede conferma
  await english.click();
  await page.getByRole("button", { name: "Togli l'inglese" }).click();
  assert.equal(await english.getAttribute("aria-pressed"), "false");
  await saved(page);
  assert.equal(calls.length, 0, "nessuna chiamata a Claude prima dell'acquisto");
  assert.deepEqual(problems, []);
  await context.close();
});

test("acquistato: traduzione automatica con Opus 5.5, solo i testi mancanti, al massimo 10 volte", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await draftOnLanguages(page);
  await page.getByRole("button", { name: /Inglese/ }).click();
  await saved(page);
  sql(`update invitations set unlocked_at = now() where id = '${id}'`);
  await page.reload();

  const auto = page.locator("section", { has: page.getByRole("heading", { name: "Traduzione automatica" }) });
  await auto.getByText("10 di 10").waitFor();
  const toTranslate = await page.getByLabel(/^In inglese:/).count();
  assert.ok(toTranslate > 3);

  await page.getByRole("button", { name: "Traduci in automatico" }).click();
  await auto.getByText(/Abbiamo tradotto \d+ testi/).waitFor();
  await auto.getByText("9 di 10").waitFor();
  const firstValue = await page.getByLabel(/^In inglese:/).first().inputValue();
  assert.match(firstValue, /^EN: /);
  await page.getByText("Tradotto in automatico: rileggetelo.").first().waitFor();
  await saved(page);

  // La richiesta a Claude
  assert.equal(calls.length, 1);
  const call = calls[0];
  assert.equal(call.body.model, "claude-opus-5-5");
  assert.equal(call.body.fallbacks, "default");
  assert.match(call.headers["anthropic-beta"], /server-side-fallback-2026-07-01/);
  assert.equal(call.body.output_config.format.type, "json_schema");
  const items = JSON.parse(call.body.messages[0].content).items;
  assert.equal(items.length, toTranslate);
  assert.ok(items.every((i) => typeof i.text === "string" && i.label));

  // Salvato: dopo il ricaricamento c'è ancora, e tutto risulta tradotto
  await page.reload();
  await page.getByText("Tutto tradotto").waitFor();

  // Niente da tradurre: non si chiama Claude e non si scala nulla
  await page.getByRole("button", { name: "Traduci in automatico" }).click();
  await page.getByRole("alert").filter({ hasText: "È già tutto tradotto" }).waitFor();
  assert.equal(calls.length, 1);
  await auto.getByText("9 di 10").waitFor();

  // Rifiuto del modello: errore chiaro, nessuna traduzione scalata
  await page.getByRole("tab", { name: /Tutti/ }).click();
  await page.getByLabel(/^In inglese:/).first().fill("");
  await saved(page);
  mode = "refuse";
  await page.getByRole("button", { name: "Traduci in automatico" }).click();
  await page.getByRole("alert").filter({ hasText: "Non siamo riusciti a tradurre" }).waitFor();
  mode = "ok";
  assert.equal(sql(`select used from invitation_translations where invitation_id = '${id}'`), "1");

  // Esaurite le 10: il pulsante si spegne
  sql(`update invitation_translations set used = 10 where invitation_id = '${id}'`);
  await page.reload();
  await auto.getByText("0 di 10").waitFor();
  assert.equal(await page.getByRole("button", { name: "Traduci in automatico" }).isDisabled(), true);
  assert.deepEqual(problems, []);
  await context.close();
});
