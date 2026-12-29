// Test end-to-end dell'accesso con codice OTP (CLAUDE.md §8: "login OTP").
// Servono: Supabase locale (npm run db:start) e l'app avviata (npm run build && npm start).
// Uso: npm run test:e2e   (E2E_BASE e MAILPIT_URL per cambiare indirizzi)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.E2E_BASE ?? "http://localhost:3000";
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
let browser;

before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
});

/** Aspetta l'email con il codice per `to` e restituisce le 6 cifre. */
async function readCode(to, { after: since = 0 } = {}) {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const { messages = [] } = await res.json();
    const fresh = messages.find((m) => Date.parse(m.Created) > since);
    if (fresh) {
      const match = fresh.Subject.match(/(\d{6})/);
      assert.ok(match, `codice nell'oggetto: ${fresh.Subject}`);
      return match[1];
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`nessuna email per ${to}`);
}

async function newPage(locale = "it-IT") {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale });
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => {
    if (m.type() === "error" && /Content Security Policy|Refused/i.test(m.text())) problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(e.message));
  return { page, problems, context };
}

test("senza accesso, /app porta alla pagina di accesso ricordando la destinazione", async () => {
  const { page, context } = await newPage();
  await page.goto(`${BASE}/app`);
  assert.match(page.url(), /\/app\/accesso\?next=%2Fapp$/);
  assert.equal(await page.getByRole("heading", { level: 1 }).innerText(), "Il vostro invito vi aspetta");
  await context.close();
});

test("email non valida: messaggio d'errore collegato al campo", async () => {
  const { page, context } = await newPage();
  await page.goto(`${BASE}/app/accesso`);
  await page.getByLabel("La vostra email").fill("giulia@email");
  await page.getByRole("button", { name: "Ricevi il codice" }).click();
  await assert.doesNotReject(page.getByRole("alert").filter({ hasText: "Controllate l'email" }).waitFor());
  await context.close();
});

test("accesso completo: email, codice sbagliato, codice giusto, uscita", async () => {
  const { page, problems, context } = await newPage();
  const email = `e2e-${Date.now()}@unfold.test`;
  await page.goto(`${BASE}/app/accesso`);

  const sentAt = Date.now() - 1000;
  await page.getByLabel("La vostra email").fill(email);
  await page.getByRole("button", { name: "Ricevi il codice" }).click();
  await page.getByRole("heading", { name: "Controllate la posta" }).waitFor();
  assert.match(await page.locator("p", { hasText: "Abbiamo scritto a" }).innerText(), new RegExp(email));
  assert.match(await page.getByText(/Rimanda tra 0:\d\d/).innerText(), /Rimanda tra 0:(2\d|30)/);
  const code = await readCode(email, { after: sentAt });

  // Codice sbagliato
  const wrong = code === "000000" ? "111111" : "000000";
  await page.getByLabel("Cifra 1 di 6").fill(wrong);
  await page.getByRole("alert").filter({ hasText: "non è corretto" }).waitFor();

  // Codice giusto (incollato nella prima casella, come il riempimento automatico)
  await page.getByLabel("Cifra 1 di 6").fill(code);
  await page.waitForURL(`${BASE}/app`);
  await page.goto(`${BASE}/app/aiuto`);
  await page.getByText(`Siete entrati come ${email}.`).waitFor();

  // Ricaricando si resta dentro
  await page.reload();
  await page.goto(`${BASE}/app/aiuto`);
  await page.getByText(`Siete entrati come ${email}.`).waitFor();

  // Uscita
  await page.getByRole("button", { name: "Esci" }).click();
  await page.waitForURL(/\/app\/accesso/);
  await page.goto(`${BASE}/app`);
  assert.match(page.url(), /\/app\/accesso/);

  assert.deepEqual(problems, [], "nessun errore CSP o JavaScript");
  await context.close();
});

test("?lang=en mostra l'inglese e la scelta resta memorizzata", async () => {
  const { page, context } = await newPage();
  await page.goto(`${BASE}/app/accesso?lang=en`);
  assert.equal(await page.getByRole("heading", { level: 1 }).innerText(), "Your invitation is waiting");
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  await page.goto(`${BASE}/app/accesso`);
  assert.equal(await page.getByRole("heading", { level: 1 }).innerText(), "Your invitation is waiting");
  await page.getByRole("link", { name: "Passa all'italiano" }).click();
  await page.getByRole("heading", { name: "Il vostro invito vi aspetta" }).waitFor();
  await context.close();
});

test("prima visita: browser in tedesco → inglese; la scelta dell'italiano resta nel cookie", async () => {
  const { page, context } = await newPage("de-DE");
  await page.goto(`${BASE}/app/accesso`);
  assert.equal(await page.getByRole("heading", { level: 1 }).innerText(), "Your invitation is waiting");
  assert.equal((await context.cookies()).some((c) => c.name === "NEXT_LOCALE"), false, "senza scelta nessun cookie");
  await page.getByRole("link", { name: "Passa all'italiano" }).click();
  await page.getByRole("heading", { name: "Il vostro invito vi aspetta" }).waitFor();
  await page.goto(`${BASE}/app/accesso`);
  assert.equal(await page.getByRole("heading", { level: 1 }).innerText(), "Il vostro invito vi aspetta");
  assert.equal((await context.cookies()).find((c) => c.name === "NEXT_LOCALE")?.value, "it");
  await context.close();
});

test("next esterno viene ignorato", async () => {
  const { page, context } = await newPage();
  await page.goto(`${BASE}/app/accesso?next=https://evil.test`);
  // Il form torna su /app dopo l'accesso: lo verifichiamo leggendo il valore passato al componente
  const html = await page.content();
  assert.ok(!html.includes("evil.test\""), "il next esterno non arriva al form");
  await context.close();
});

test("un utente dei dati finti (seed.sql) entra con il codice", async () => {
  const { page, context } = await newPage();
  const email = "giulia.marco@unfold.test";
  await page.goto(`${BASE}/app/accesso`);
  const sentAt = Date.now() - 1000;
  await page.getByLabel("La vostra email").fill(email);
  await page.getByRole("button", { name: "Ricevi il codice" }).click();
  await page.getByRole("heading", { name: "Controllate la posta" }).waitFor();
  await page.getByLabel("Cifra 1 di 6").fill(await readCode(email, { after: sentAt }));
  await page.waitForURL(`${BASE}/app`);
  await page.goto(`${BASE}/app/aiuto`);
  await page.getByText(`Siete entrati come ${email}.`).waitFor();
  await context.close();
});

test("l'informativa si apre senza accesso, anche in inglese, e il login la collega", async () => {
  const { page, problems, context } = await newPage();
  await page.goto(`${BASE}/app/accesso`);
  await page.getByRole("link", { name: "privacy policy" }).click();
  await page.waitForURL(`${BASE}/app/informativa`);
  await page.getByRole("heading", { level: 1, name: "I dati nella piattaforma" }).waitFor();
  await page.goto(`${BASE}/app/informativa?lang=en#ospiti`);
  await page.getByRole("heading", { level: 2, name: "Guests' data" }).waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});
