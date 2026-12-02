import { expect, test, type Page } from "@playwright/test";
import { signIn, uniqueEmail } from "./helpers";

const WORKER = "http://localhost:8787";

/** Bozza dal modulo "Iniziate da qui", con link scelto e pubblicata con un codice. */
async function createAndPublish(page: Page, template: string, code: string, dateLabel: string) {
  await page.goto(`/area/nuovo?template=${template}`);
  await page.getByLabel("Primo nome").fill("Sara");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel(dateLabel).fill("2027-09-18");
  await page.getByRole("button", { name: "Create la bozza" }).click();
  await expect(page).toHaveURL(/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)![1];
  const slug = `${template}-${Date.now().toString(36)}`;
  await page.goto(`/area/inviti/${id}/modifica/link`);
  await page.getByLabel(/Indirizzo/).fill(slug);
  await page.getByRole("button", { name: "Salva il link" }).click();
  await expect(page.locator("#slug-state")).toHaveText("Link salvato.");
  await page.goto(`/area/inviti/${id}/pubblica`);
  await page.getByLabel("Codice regalo").fill(code);
  await page.getByRole("button", { name: "Pubblicate ora" }).click();
  await page.getByRole("button", { name: "Pubblica comunque" }).click();
  await expect(page).toHaveURL(/pubblicato$/);
  return { id, slug };
}

test("il catalogo mostra il Save the Date come prodotto a parte", async ({ page }) => {
  await page.goto("/catalogo");
  const std = page.getByTestId("template-madreperla-std");
  await expect(page.getByRole("heading", { name: "Save the Date", exact: true })).toBeVisible();
  await expect(std).toContainText("39 €");
  await expect(std).toContainText("29 € con l'invito Complete");
  await std.getByRole("link").click();
  await expect(page).toHaveURL(/\/catalogo\/madreperla-std$/);
  await expect(page.getByTestId("price-std")).toContainText("39 €");
  await expect(page.getByTestId("tier-essential")).toHaveCount(0);
});

test("una coppia con l'invito Complete crea e pubblica il Save the Date", async ({ page, request }) => {
  await signIn(page, uniqueEmail("std"));
  // Prima l'invito Complete: dà diritto al prezzo riservato.
  await createAndPublish(page, "madreperla", "UNF-TEST-0006", "Il grande giorno");

  // Il Save the Date: niente giorni né versioni da scegliere.
  await page.goto("/area/nuovo?template=madreperla-std");
  await expect(page.getByText("Quanti giorni di festa")).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Essential" })).toHaveCount(0);
  await page.getByLabel("Primo nome").fill("Sara");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il giorno del matrimonio").fill("2027-09-18");
  await page.getByLabel("English").check();
  await page.getByRole("button", { name: "Create la bozza" }).click();
  await expect(page).toHaveURL(/modifica\/giorni$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("I vostri dati");
  await expect(page.getByRole("radio", { name: "2 giorni" })).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Complete" })).toHaveCount(0);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)![1];

  // Solo le pagine del Save the Date.
  await page.goto(`/area/inviti/${id}/modifica/pagine`);
  await expect(page.getByText("Conferma la presenza")).toHaveCount(0);

  const slug = `std-${Date.now().toString(36)}`;
  await page.goto(`/area/inviti/${id}/modifica/link`);
  await page.getByLabel(/Indirizzo/).fill(slug);
  await page.getByRole("button", { name: "Salva il link" }).click();
  await expect(page.locator("#slug-state")).toHaveText("Link salvato.");

  await page.goto(`/area/inviti/${id}/pubblica`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pubblicate il Save the Date");
  await expect(page.getByText("Prezzo riservato a chi ha l'invito Complete")).toBeVisible();
  await expect(page.locator(".publish__price")).toContainText("29 €");
  // Un codice per inviti non pubblica un Save the Date.
  await page.getByLabel("Codice regalo").fill("UNF-TEST-0004");
  await page.getByRole("button", { name: "Pubblicate ora" }).click();
  await page.getByRole("button", { name: "Pubblica comunque" }).click();
  await expect(page.locator(".error")).toContainText(/altro prodotto|già stato usato/);
  await page.getByLabel("Codice regalo").fill("UNF-TEST-0007");
  await page.getByRole("button", { name: "Pubblica comunque" }).click();
  await expect(page).toHaveURL(/pubblicato$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Il vostro Save the Date è pronto da spedire");
  await expect(page.getByText(/Completo fino al 18 settembre 2027/)).toBeVisible();

  // Gli ospiti vedono il Save the Date, in due lingue e senza RSVP.
  const html = await (await request.get(`${WORKER}/${slug}`)).text();
  expect(html).toContain("Apri il Save the Date toccando il sigillo");
  expect(html).not.toContain('data-section="rsvp"');
  expect(await (await request.get(`${WORKER}/${slug}?lang=en`)).text()).toContain("Open the Save the Date by tapping the seal");

  // Nell'area clienti: due prodotti, due link indipendenti.
  await page.goto("/area");
  await expect(page.locator(".inv").filter({ hasText: "Save the Date" }).getByText(`unfoldinvites.com/${slug}`)).toBeVisible();
  await expect(page.getByRole("link", { name: "Risposte" })).toHaveCount(1);
});

test("il 3D Pop-Up: dal catalogo alla pubblicazione, e l'ospite apre il biglietto", async ({ page, browser }) => {
  await page.goto("/catalogo");
  const card = page.getByTestId("template-madreperla-popup");
  await expect(page.getByRole("heading", { name: "Save the Date 3D Pop-Up", exact: true })).toBeVisible();
  await expect(card).toContainText("59 €");

  await signIn(page, uniqueEmail("popup"), "/accedi?next=/area/nuovo?template=madreperla-popup");
  await expect(page.getByText("Quanti giorni di festa")).toHaveCount(0);
  await page.getByLabel("Primo nome").fill("Ada");
  await page.getByLabel("Secondo nome").fill("Leo");
  await page.getByLabel("Il giorno del matrimonio").fill("2027-05-22");
  await page.getByRole("button", { name: "Create la bozza" }).click();
  await expect(page).toHaveURL(/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)![1];
  const slug = `ada-leo-pop-${Date.now().toString(36)}`;
  await page.goto(`/area/inviti/${id}/modifica/link`);
  await page.getByLabel(/Indirizzo/).fill(slug);
  await page.getByRole("button", { name: "Salva il link" }).click();
  await expect(page.locator("#slug-state")).toHaveText("Link salvato.");
  await page.goto(`/area/inviti/${id}/pubblica`);
  await expect(page.getByText("Save the Date 3D Pop-Up")).toBeVisible();
  // Un codice del Save the Date normale non pubblica il Pop-Up.
  await page.getByLabel("Codice regalo").fill("UNF-TEST-0007");
  await page.getByRole("button", { name: "Pubblicate ora" }).click();
  await page.getByRole("button", { name: "Pubblica comunque" }).click();
  await expect(page.locator(".error")).toContainText(/altro prodotto|già stato usato/);
  await page.getByLabel("Codice regalo").fill("UNF-TEST-0011");
  await page.getByRole("button", { name: "Pubblica comunque" }).click();
  await expect(page).toHaveURL(/pubblicato$/);

  // L'ospite tocca il biglietto: si apre, gli strati si alzano, poi la pagina.
  const guest = await (await browser.newContext()).newPage();
  await guest.goto(`${WORKER}/${slug}`);
  await expect(guest.locator(".pop")).toBeVisible();
  await expect(guest.locator(".env")).toHaveCount(0);
  await guest.getByRole("button", { name: "Apri il biglietto toccando il sigillo" }).click();
  await expect(guest.locator(".pop__layer--names")).toContainText("Ada");
  await expect(guest.locator(".pop")).toHaveCount(0, { timeout: 8000 });
  await expect(guest.locator(".sec--cover")).toBeVisible();

  // Con il movimento ridotto: solo una dissolvenza.
  const calm = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
  await calm.goto(`${WORKER}/${slug}`);
  await calm.getByRole("button", { name: "Apri il biglietto toccando il sigillo" }).click();
  await expect(calm.locator(".pop")).toHaveCount(0, { timeout: 2000 });
});
