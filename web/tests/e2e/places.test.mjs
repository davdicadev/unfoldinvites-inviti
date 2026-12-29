// Luoghi con i suggerimenti di Google Maps (Places API New), tramite il server dell'app.
// Usa un finto servizio Google locale: avviare l'app con
//   GOOGLE_MAPS_API_KEY=test-e2e GOOGLE_PLACES_BASE_URL=http://127.0.0.1:54398 npx next start
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { BASE, chromium, newPage, signIn, sql } from "./helpers.mjs";

let browser;
let fake;
const calls = [];

before(async () => {
  browser = await chromium.launch();
  fake = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      calls.push({ method: req.method, url: req.url, headers: req.headers, body: body ? JSON.parse(body) : null });
      res.writeHead(200, { "content-type": "application/json" });
      if (req.url === "/v1/places:autocomplete") {
        return res.end(
          JSON.stringify({
            suggestions: [
              { placePrediction: { placeId: "ChIJ_villa_melzi", structuredFormat: { mainText: { text: "Villa Melzi" }, secondaryText: { text: "Via Lungolario Manzoni, Bellagio CO, Italia" } } } },
              { placePrediction: { placeId: "ChIJ_villa_serbelloni", structuredFormat: { mainText: { text: "Villa Serbelloni" }, secondaryText: { text: "Via Roma 1, Bellagio CO, Italia" } } } },
            ],
          }),
        );
      }
      const m = req.url.match(/^\/v1\/places\/([^?]+)/);
      res.end(JSON.stringify(m ? { id: decodeURIComponent(m[1]) } : {}));
    });
  });
  await new Promise((r) => fake.listen(54398, "127.0.0.1", r));
});
after(async () => {
  await browser?.close();
  fake.closeAllConnections(); // l'app tiene aperte le connessioni: senza, close() aspetta
  await new Promise((r) => fake.close(r));
});

async function expectEventually(check, ms = 5000) {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error("condizione non raggiunta");
    await new Promise((r) => setTimeout(r, 100));
  }
}

async function draftOnCeremony(page) {
  await signIn(page, `luoghi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Elena");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il giorno del sì").fill("2027-07-10");
  await page.getByLabel("Dove").fill("Bellagio");
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  await page.goto(`${BASE}/app/inviti/${id}/modifica/sezioni`);
  await page.locator("ol > li button[aria-expanded]", { hasText: "Cerimonia e ricevimento" }).first().click();
  return id;
}

test("luoghi: suggerimenti mentre si scrive, scelta con la tastiera, Apri in Maps sul luogo esatto", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await draftOnCeremony(page);
  calls.length = 0;

  const field = page.getByRole("combobox", { name: "Indirizzo" }).first();
  await field.fill("Villa Me");
  const list = page.getByRole("listbox", { name: "Suggerimenti" });
  await list.getByRole("option", { name: /Villa Melzi/ }).waitFor();
  await list.getByText("Suggerimenti da Google Maps").waitFor();
  // Una sola richiesta per la parola intera (pausa di 400 ms), con chiave e campi minimi
  assert.equal(calls.filter((c) => c.url === "/v1/places:autocomplete").length, 1);
  const search = calls[0];
  assert.equal(search.headers["x-goog-api-key"], "test-e2e");
  assert.match(search.headers["x-goog-fieldmask"], /placePrediction\.placeId/);
  assert.equal(search.body.input, "Villa Me");
  assert.equal(search.body.languageCode, "it");
  assert.match(search.body.sessionToken, /^[A-Za-z0-9_-]{16,64}$/);
  assert.equal(search.headers["x-forwarded-for"], undefined, "a Google non arriva l'IP degli sposi");

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await list.waitFor({ state: "hidden" });
  // Un solo campo: nell'invito il nome fa da titolo e il resto va sotto
  assert.equal(await field.inputValue(), "Villa Melzi, Via Lungolario Manzoni, Bellagio CO, Italia");
  assert.equal(await page.getByRole("textbox", { name: "Luogo", exact: true }).count(), 0, "niente campo Luogo a parte");
  await page.getByText("Apri in Maps porta a questo luogo").waitFor();
  // La sessione si chiude chiedendo solo l'id, nella stessa sessione dei suggerimenti
  await expectEventually(() => calls.some((c) => c.url.startsWith("/v1/places/ChIJ_villa_melzi")));
  const pick = calls.find((c) => c.url.startsWith("/v1/places/ChIJ_villa_melzi"));
  assert.ok(pick, "dettagli del luogo chiesti");
  assert.equal(pick.headers["x-goog-fieldmask"], "id");
  assert.ok(pick.url.includes(`sessionToken=${search.body.sessionToken}`));
  await expectEventually(() => sql(`select content::text like '%ChIJ_villa_melzi%' from invitations where id = '${id}'`) === "t", 8000);
  assert.equal(sql(`select searches || '/' || picks from invitation_place_search where invitation_id = '${id}'`), "1/1");

  const preview = await context.newPage();
  await preview.goto(`${BASE}/frame/invito/${id}?open=1`);
  const href = await preview.locator('[data-section="ceremony"] a[href*="google.com/maps"]').first().getAttribute("href");
  assert.match(href, /query=Villa%20Melzi%2C%20Via%20Lungolario/);
  assert.match(href, /query_place_id=ChIJ_villa_melzi/);
  await preview.close();

  const event0 = (k) => sql(`select content->'sections'->(select (i - 1)::int from jsonb_array_elements(content->'sections') with ordinality as x(s, i) where s->>'type' = 'ceremony' limit 1)->'events'->0->>'${k}' from invitations where id = '${id}'`);
  assert.equal(event0("venue"), "Villa Melzi");
  assert.equal(event0("address"), "Via Lungolario Manzoni, Bellagio CO, Italia");

  // Scrivere a mano scollega il luogo; la virgola resta mentre si scrive e divide le due righe
  await field.fill("");
  await field.pressSequentially("Villa sul lago, Bellagio (CO)");
  assert.equal(await field.inputValue(), "Villa sul lago, Bellagio (CO)");
  await page.getByText("Apri in Maps porta a questo luogo").waitFor({ state: "detached" });
  await page.keyboard.press("Escape");
  await expectEventually(() => event0("venue") === "Villa sul lago" && event0("address") === "Bellagio (CO)" && event0("placeId") === "", 8000);
  assert.deepEqual(problems, []);
  await context.close();
});

test("luoghi: a tetto pieno nessuna chiamata a Google, si scrive a mano", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await draftOnCeremony(page);
  sql(`insert into invitation_place_search (invitation_id, searches) values ('${id}', 300)`);
  calls.length = 0;
  const field = page.getByRole("combobox", { name: "Indirizzo" }).first();
  await field.fill("Villa Me");
  await page.getByText("Suggerimenti finiti per questo invito: scrivete luogo e indirizzo a mano.").waitFor();
  assert.equal(calls.length, 0);
  assert.equal(await page.getByRole("listbox", { name: "Suggerimenti" }).isVisible(), false);
  assert.equal(await field.inputValue(), "Villa Me");
  assert.deepEqual(problems, []);
  await context.close();
});

test("luoghi: il tetto giornaliero della piattaforma ferma i suggerimenti", async () => {
  const { page, problems, context } = await newPage(browser);
  await draftOnCeremony(page);
  sql(`insert into private.place_search_daily (day, searches) values ((now() at time zone 'utc')::date, 300) on conflict (day) do update set searches = 300`);
  calls.length = 0;
  try {
    await page.getByRole("combobox", { name: "Indirizzo" }).first().fill("Villa Me");
    await page.getByText("Suggerimenti in pausa fino a domani: intanto scrivete luogo e indirizzo a mano.").waitFor();
    assert.equal(calls.length, 0);
  } finally {
    sql(`delete from private.place_search_daily`);
  }
  assert.deepEqual(problems, []);
  await context.close();
});
