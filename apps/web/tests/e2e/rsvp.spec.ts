import { expect, test, type Page } from "@playwright/test";
import { signIn, uniqueEmail } from "./helpers";

const WORKER = "http://localhost:8787";

/** Invito Complete su tre giorni, pubblicato con un codice di prova. */
async function publishedThreeDays(page: Page, code: string) {
  await signIn(page, uniqueEmail("rsvp"), "/accedi?next=/area/nuovo?template=madreperla");
  await page.getByLabel("Primo nome").fill("Sara");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il grande giorno").fill("2027-09-18");
  await page.getByRole("radio", { name: "3 giorni" }).click();
  await page.getByRole("button", { name: "Create la bozza" }).click();
  await expect(page).toHaveURL(/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)![1];
  const slug = `rsvp-${Date.now().toString(36)}`;
  await page.goto(`/area/inviti/${id}/modifica/link`);
  await page.getByLabel("Indirizzo dell'invito").fill(slug);
  await page.getByRole("button", { name: "Salva il link" }).click();
  await expect(page.locator("#slug-state")).toHaveText("Link salvato.");
  await page.goto(`/area/inviti/${id}/pubblica`);
  await page.getByLabel("Codice regalo").fill(code);
  await page.getByRole("button", { name: "Pubblicate ora" }).click();
  await page.getByRole("button", { name: "Pubblica comunque" }).click();
  await expect(page).toHaveURL(/pubblicato$/);
  return { id, slug };
}

test("un ospite risponde giorno per giorno e la coppia vede la risposta", async ({ page, browser }) => {
  const { id, slug } = await publishedThreeDays(page, "UNF-TEST-0004");

  const guest = await (await browser.newContext()).newPage();
  await guest.goto(`${WORKER}/${slug}`);
  await guest.getByRole("button", { name: /Apri l'invito/ }).click();
  const rsvp = guest.locator(".rsvp");
  await rsvp.scrollIntoViewIfNeeded();
  await guest.getByLabel("Nome e cognome").fill("Francesca Rinaldi");
  const days = rsvp.locator(".rsvp__days fieldset");
  await expect(days).toHaveCount(3);
  await days.nth(0).locator('input[value="yes"]').check();
  await days.nth(1).locator('input[value="yes"]').check();
  // Senza risposta per il terzo giorno il modulo non parte.
  await guest.getByRole("button", { name: "Invia la risposta" }).click();
  await expect(rsvp.locator("#rsvp-att-err")).toBeVisible();
  await days.nth(2).locator('input[value="no"]').check();
  await guest.getByRole("button", { name: "Aggiungi un accompagnatore" }).click();
  // Le allergie sono dati sanitari: serve il consenso.
  await guest.getByLabel("Allergie o intolleranze").fill("Celiachia");
  await guest.getByRole("button", { name: "Invia la risposta" }).click();
  await expect(rsvp.locator("#rsvp-consent-err")).toBeVisible();
  await rsvp.locator('input[name="allergiesConsent"]').check();
  await guest.getByRole("button", { name: "Invia la risposta" }).click();
  await expect(rsvp.locator(".rsvp__thanks")).toHaveText("Grazie, Francesca!");

  // Ricaricando, l'ospite rivede la sua risposta e la modifica senza crearne un'altra.
  await guest.reload();
  await guest.getByRole("button", { name: /Apri l'invito/ }).click();
  await expect(rsvp).toHaveAttribute("data-view", "done");
  await rsvp.scrollIntoViewIfNeeded();
  await rsvp.locator(".rsvp__edit").click();
  await rsvp.locator(".rsvp__days fieldset").nth(0).locator('input[value="no"]').check();
  await guest.getByRole("button", { name: "Invia la risposta" }).click();
  await expect(rsvp.locator(".rsvp__thanks")).toHaveText("Grazie, Francesca!");

  // La coppia vede una risposta sola, già modificata, con i conteggi per giorno.
  await page.goto(`/area/inviti/${id}/risposte`);
  await expect(page.getByTestId("response")).toHaveCount(1);
  await expect(page.getByTestId("day-d1")).toContainText("0 persone");
  await expect(page.getByTestId("day-d2")).toContainText("2 persone");
  await expect(page.getByTestId("response")).toContainText("Celiachia");

  // Export per Excel.
  const csv = await page.request.get(`/area/inviti/${id}/risposte/export`);
  expect(csv.headers()["content-type"]).toContain("text/csv");
  const text = await csv.text();
  expect(text.charCodeAt(0)).toBe(0xfeff);
  expect(text).toContain('"Francesca Rinaldi";"No";"Sì";"No";"1";"Celiachia"');

  // Un'altra coppia non vede né scarica queste risposte.
  const other = await (await browser.newContext()).newPage();
  await signIn(other, uniqueEmail("curiosa"));
  expect((await other.request.get(`/area/inviti/${id}/risposte/export`)).status()).toBe(404);
  expect((await other.goto(`/area/inviti/${id}/risposte`))?.status()).toBe(404);

  // La coppia elimina la risposta.
  await page.getByRole("button", { name: "Eliminare la risposta di Francesca Rinaldi?" }).click();
  await page.getByRole("button", { name: "Sì, elimina" }).click();
  await expect(page.getByText("Risposta eliminata.")).toBeVisible();
  await expect(page.getByTestId("response")).toHaveCount(0);
});

test("una formula nel nome non passa nell'export", async ({ page, request }) => {
  const { id } = await publishedThreeDays(page, "UNF-TEST-0005");
  const res = await request.post(`${WORKER}/r/${id}`, {
    headers: { "Content-Type": "application/json", Origin: WORKER },
    data: { name: '=HYPERLINK("http://esempio.test","clic")', days: { d1: true, d2: true, d3: true }, companions: 0, lang: "it" },
  });
  expect(res.status()).toBe(201);
  const text = await (await page.request.get(`/area/inviti/${id}/risposte/export`)).text();
  expect(text).toContain(`"'=HYPERLINK(""http://esempio.test"",""clic"")"`);
});
