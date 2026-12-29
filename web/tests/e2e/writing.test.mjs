// Aiuto AI per i testi (passo Sezioni): proposte da usare una per una, 10 richieste in bozza,
// 30 dopo l'acquisto. Usa un finto servizio Claude locale, come il passo Lingue: avviare l'app con
//   ANTHROPIC_API_KEY=test-e2e ANTHROPIC_BASE_URL=http://127.0.0.1:54399 npx next start
// (i file e2e girano uno alla volta: la porta del finto servizio è la stessa).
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
      calls.push({ headers: req.headers, body: json });
      const fields = JSON.parse(json.messages?.[0]?.content ?? "{}").fields ?? [];
      const reply = (content, stop_reason) =>
        res.writeHead(200, { "content-type": "application/json" }).end(
          JSON.stringify({ id: "msg_test", type: "message", role: "assistant", model: json.model, content, stop_reason, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 } }),
        );
      if (mode === "refuse") return reply([], "refusal");
      const texts = fields.map((f) => ({ id: f.id, text: `Nuovo ${f.label}`.slice(0, f.maxLength ?? 200) + (f.multiline ? "\nCon affetto, vi aspettiamo." : "") }));
      reply([{ type: "text", text: JSON.stringify({ texts }) }], "end_turn");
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

async function draftOnSections(page) {
  await signIn(page, `testi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@unfold.test`, "/app/inizia");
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
  await page.getByRole("heading", { level: 1, name: "Cosa raccontare" }).waitFor();
  return id;
}

test("bozza: l'assistente propone i testi di una sezione, si usano e si salvano; 10 richieste", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await draftOnSections(page);
  const help = page.locator("section", { has: page.getByText("Dubbi su cosa scrivere?") });
  await help.getByRole("button", { name: "Chiedi aiuto" }).click();
  await help.getByText("Ancora 10 richieste su 10 prima dell'acquisto. Dopo l'acquisto ne avrete altre 30.").waitFor();

  await help.getByLabel("Sezione").selectOption({ label: "Dress code" });
  await help.getByLabel("Cosa volete raccontare? (facoltativo)").fill("Tono allegro, niente cravatta");
  await help.getByRole("button", { name: "Proponete i testi" }).click();
  await help.getByRole("heading", { name: "Le proposte dell'assistente" }).waitFor();
  await help.getByText("Ancora 9 richieste su 10").waitFor();
  assert.equal(sql(`select used_draft from invitation_writing_help where invitation_id = '${id}'`), "1");

  // La richiesta a Claude: Opus 5.5, sforzo basso, riserva in caso di rifiuto, esempi segnalati
  assert.equal(calls.length, 1);
  const call = calls[0].body;
  assert.equal(call.model, "claude-opus-5-5");
  assert.equal(call.output_config.effort, "low");
  assert.equal(call.output_config.format.type, "json_schema");
  assert.equal(call.fallbacks, "default");
  assert.match(calls[0].headers["anthropic-beta"], /server-side-fallback-2026-07-01/);
  const payload = JSON.parse(call.messages[0].content);
  assert.equal(payload.section, "Dress code");
  assert.equal(payload.note, "Tono allegro, niente cravatta");
  assert.deepEqual(payload.couple, { partner1: "Elena", partner2: "Tommaso" });
  assert.ok(payload.fields.some((f) => f.label === "Testo" && f.example === true), "il testo d'esempio è segnalato");

  // Uso una proposta sola, poi tutte
  await help.getByRole("button", { name: "Usa il testo proposto per «Stile»" }).click();
  await help.getByText("Usato").first().waitFor();
  await help.getByRole("button", { name: "Usa tutti" }).click();
  await saved(page);
  const text = sql(`select s->>'text' from invitations, jsonb_array_elements(content->'sections') s where id = '${id}' and s->>'type' = 'dresscode'`);
  assert.equal(text, "Nuovo Testo\nCon affetto, vi aspettiamo.");
  const style = sql(`select s->>'style' from invitations, jsonb_array_elements(content->'sections') s where id = '${id}' and s->>'type' = 'dresscode'`);
  assert.equal(style, "Nuovo Stile");

  // Dalla sezione aperta: "Chiedi aiuto per i testi" sceglie quella sezione
  await page.getByRole("button", { name: /^La nostra storia/ }).click();
  await page.getByRole("button", { name: "Chiedi aiuto per i testi" }).click();
  assert.equal(await help.getByLabel("Sezione").locator("option:checked").textContent(), "La nostra storia");

  // Rifiuto del modello: messaggio chiaro, nessuna richiesta scalata
  mode = "refuse";
  await help.getByRole("button", { name: "Un'altra proposta" }).click();
  await help.getByRole("alert").filter({ hasText: "L'assistente non è riuscito a scrivere questa proposta" }).waitFor();
  mode = "ok";
  assert.equal(sql(`select used_draft from invitation_writing_help where invitation_id = '${id}'`), "1");

  // Finite le 10 della bozza: il pulsante si spegne e si spiega che dopo l'acquisto ce ne sono altre 30
  sql(`update invitation_writing_help set used_draft = 10 where invitation_id = '${id}'`);
  await page.reload();
  await help.getByRole("button", { name: "Chiedi aiuto" }).click();
  await help.getByText("Ancora 0 richieste su 10 prima dell'acquisto. Dopo l'acquisto ne avrete altre 30.").waitFor();
  assert.ok(await help.getByRole("button", { name: "Proponete i testi" }).isDisabled());

  // Dopo l'acquisto: altre 30
  sql(`update invitations set unlocked_at = now() where id = '${id}'`);
  await page.reload();
  await help.getByRole("button", { name: "Chiedi aiuto" }).click();
  await help.getByText("Ancora 30 richieste su 30.").waitFor();
  assert.ok(await help.getByRole("button", { name: "Proponete i testi" }).isEnabled());

  assert.deepEqual(problems, []);
  await context.close();
});
