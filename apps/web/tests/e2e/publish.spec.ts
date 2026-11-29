import { expect, test, type Page } from "@playwright/test";
import { signIn, uniqueEmail } from "./helpers";

const WORKER = "http://localhost:8787";

/** Nuova bozza di una coppia nuova, con link già scelto. */
async function draftWithLink(page: Page, opts: { english?: boolean } = {}) {
  await signIn(page, uniqueEmail("pubblica"), "/accedi?next=/area/nuovo?template=madreperla");
  await page.getByLabel("Primo nome").fill("Sara");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il grande giorno").fill("2027-09-18");
  if (opts.english) await page.getByLabel("English").check();
  await page.getByRole("button", { name: "Create la bozza" }).click();
  await expect(page).toHaveURL(/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)![1];
  const slug = `sara-tommaso-${Date.now().toString(36)}`;
  await page.goto(`/area/inviti/${id}/modifica/link`);
  await page.getByLabel("Indirizzo dell'invito").fill(slug);
  await page.getByRole("button", { name: "Salva il link" }).click();
  await expect(page.locator("#slug-state")).toHaveText("Link salvato.");
  return { id, slug };
}

async function publishWith(page: Page, id: string, code: string) {
  await page.goto(`/area/inviti/${id}/pubblica`);
  await page.getByLabel("Codice regalo").fill(code);
  await page.getByRole("button", { name: "Pubblicate ora" }).click();
  // La bozza nuova ha testi d'esempio: si pubblica comunque.
  await page.getByRole("button", { name: "Pubblica comunque" }).click();
}

test.describe("pubblicazione", () => {
  test("senza link non si pubblica: la pagina dice cosa manca", async ({ page }) => {
    await signIn(page, "anna.luca@esempio.test");
    await page.goto("/area/inviti/aaaaaaaa-0000-4000-8000-000000000002/pubblica");
    await expect(page.locator(".publish__block")).toContainText("Scegliete il link dell'invito");
    await expect(page.getByRole("button", { name: "Pubblicate ora" })).toBeDisabled();
  });

  test("con il codice regalo l'invito va online, in due lingue e senza filigrana", async ({ page, request }) => {
    const { id, slug } = await draftWithLink(page, { english: true });
    await page.goto(`/area/inviti/${id}/pubblica`);
    await page.getByLabel("Codice regalo").fill("UNF-NOPE-0000");
    await page.getByRole("button", { name: "Pubblicate ora" }).click();
    await expect(page.getByText("Alcune pagine hanno ancora testi o foto d'esempio")).toBeVisible();
    await page.getByRole("button", { name: "Pubblica comunque" }).click();
    await expect(page.locator(".error")).toHaveText("Il codice non esiste. Controllate di averlo scritto giusto.");

    await page.getByLabel("Codice regalo").fill("unf-3hd8-pl2c");
    await page.getByRole("button", { name: "Pubblica comunque" }).click();
    await expect(page).toHaveURL(new RegExp(`/area/inviti/${id}/pubblicato$`));
    await expect(page.getByTestId("published-url")).toHaveText(`localhost:8787/${slug}`);
    await expect(page.getByRole("img", { name: "QR code dell'invito" })).toBeVisible();

    const res = await request.get(`${WORKER}/${slug}`);
    expect(res.status()).toBe(200);
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    const html = await res.text();
    expect(html).toContain("Sara");
    expect(html).not.toContain("data-watermark");
    expect(html).toContain('class="unfold-lang"');
    expect(await (await request.get(`${WORKER}/${slug}?lang=en`)).text()).toContain('<html lang="en"');

    // Il codice è monouso: una seconda coppia non può usarlo.
    const other = await page.context().browser()!.newContext();
    const p2 = await other.newPage();
    const second = await draftWithLink(p2);
    await publishWith(p2, second.id, "UNF-3HD8-PL2C");
    await expect(p2.locator(".error")).toHaveText("Questo codice è già stato usato.");
    await other.close();
  });

  test("ripubblicare con un link nuovo: il vecchio porta al nuovo", async ({ page, request }) => {
    const { id, slug } = await draftWithLink(page);
    await publishWith(page, id, "UNF-9TRB-6MKD");
    await expect(page).toHaveURL(/pubblicato$/);

    const newSlug = `${slug}-bis`;
    await page.goto(`/area/inviti/${id}/modifica/link`);
    await expect(page.getByText("Cambi del link rimasti: 5 di 5")).toBeVisible();
    await page.getByLabel("Indirizzo dell'invito").fill(newSlug);
    await page.getByRole("button", { name: "Salva il link" }).click();
    await expect(page.locator("#slug-state")).toHaveText("Link salvato.");

    await page.goto(`/area/inviti/${id}/pubblica`);
    await expect(page.getByText(`Il link cambia da ${slug} a ${newSlug}`)).toBeVisible();
    await page.getByRole("button", { name: "Ripubblicate" }).click();
    await page.getByRole("button", { name: "Pubblica comunque" }).click();
    await expect(page.getByTestId("published-url")).toHaveText(`localhost:8787/${newSlug}`);

    const old = await request.get(`${WORKER}/${slug}`, { maxRedirects: 0 });
    expect(old.status()).toBe(301);
    expect(old.headers()["location"]).toBe(`${WORKER}/${newSlug}`);
    expect((await request.get(`${WORKER}/${newSlug}`)).status()).toBe(200);
  });

  test("con il PIN gli ospiti devono inserirlo", async ({ page, browser }) => {
    const { id, slug } = await draftWithLink(page);
    await page.goto(`/area/inviti/${id}/modifica/link`);
    await page.getByRole("switch", { name: "Proteggi con un PIN" }).click();
    await page.getByLabel("PIN di 4-6 cifre").fill("2709");
    await page.getByLabel("PIN di 4-6 cifre").blur();
    await expect(page.getByText("PIN salvato.")).toBeVisible();
    await publishWith(page, id, "UNF-TEST-0003");
    await expect(page.getByText("PIN per gli ospiti: 2709")).toBeVisible();

    const guest = await (await browser.newContext()).newPage();
    await guest.goto(`${WORKER}/${slug}`);
    await expect(guest.getByRole("heading", { name: "Invito riservato" })).toBeVisible();
    await guest.getByLabel("Inserite il PIN che vi hanno dato gli sposi").fill("1111");
    await guest.getByRole("button", { name: "Apri l'invito" }).click();
    await expect(guest.getByRole("alert")).toHaveText("Il PIN non è corretto. Riprovate.");
    await guest.getByLabel("Inserite il PIN che vi hanno dato gli sposi").fill("2709");
    await guest.getByRole("button", { name: "Apri l'invito" }).click();
    await expect(guest.locator("#invito")).toBeAttached();
  });

  test("Acquista porta alla lista d'attesa", async ({ page }) => {
    const { id } = await draftWithLink(page);
    await page.goto(`/area/inviti/${id}/pubblica`);
    await page.getByRole("button", { name: "Acquista" }).click();
    await expect(page.getByRole("heading", { name: "I pagamenti aprono a breve" })).toBeVisible();
    await page.getByRole("button", { name: "Avvisateci" }).click();
    await expect(page.getByRole("status")).toHaveText("Fatto: vi scriviamo appena si può acquistare.");
  });
});
