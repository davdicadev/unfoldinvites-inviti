import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { signIn, uniqueEmail } from "./helpers";

/** Nuova coppia: login e bozza creata dal modulo "Iniziate da qui". */
async function newDraft(page: Page, opts: { days?: 1 | 2 | 3; english?: boolean; tier?: "Essential" | "Complete" } = {}) {
  await signIn(page, uniqueEmail("wizard"), "/accedi?next=/area/nuovo?template=madreperla");
  await expect(page).toHaveURL(/\/area\/nuovo/);
  await page.getByLabel("Primo nome").fill("Sara");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il grande giorno").fill("2027-09-18");
  if (opts.days && opts.days > 1) await page.getByRole("radio", { name: `${opts.days} giorni` }).click();
  if (opts.tier === "Essential") await page.getByRole("radio", { name: "Essential" }).click();
  if (opts.english) await page.getByLabel("English").check();
  await page.getByRole("button", { name: "Create la bozza" }).click();
  await expect(page).toHaveURL(/\/area\/inviti\/[0-9a-f-]{36}\/modifica\/giorni$/);
  return page.url().match(/inviti\/([0-9a-f-]{36})/)![1];
}

async function waitSaved(page: Page) {
  await expect(page.getByRole("status").filter({ hasText: /Salvat/ })).toHaveText("Salvato", { timeout: 10_000 });
}

test.describe("dal catalogo alla bozza", () => {
  test("il catalogo mostra la busta e la demo si apre", async ({ page }) => {
    await page.goto("/catalogo");
    await page.getByTestId("template-madreperla").getByRole("link").click();
    await expect(page).toHaveURL(/\/catalogo\/madreperla$/);
    const demo = page.frameLocator('iframe[title="Madreperla"]');
    await expect(demo.locator("[data-watermark]")).toBeAttached();
    await expect(page.getByRole("link", { name: "Personalizzate" })).toHaveAttribute("href", /\/area\/nuovo\?template=madreperla/);
  });

  test("tre giorni in italiano e inglese: i giorni e le lingue arrivano nel wizard", async ({ page }) => {
    await newDraft(page, { days: 3, english: true });
    await expect(page.getByLabel("Primo nome")).toHaveValue("Sara");
    await expect(page.getByRole("radio", { name: "3 giorni" })).toHaveAttribute("aria-checked", "true");
    await expect(page.locator(".day-card")).toHaveCount(3);
    await expect(page.locator(".day-card.is-main input[type=date]")).toHaveValue("2027-09-18");
    await expect(page.locator(".chip").filter({ hasText: "English" })).toBeVisible();
  });
});

test.describe("wizard", () => {
  test("i testi si salvano da soli e restano dopo il ricaricamento", async ({ page }) => {
    const id = await newDraft(page);
    await page.goto(`/area/inviti/${id}/modifica/pagine`);
    await page.getByRole("button", { name: "Scrivi" }).first().click();
    await page.getByLabel("Frase sopra i nomi").fill("Con le nostre famiglie");
    await waitSaved(page);
    await page.reload();
    await page.getByRole("button", { name: "Scrivi" }).first().click();
    await expect(page.getByLabel("Frase sopra i nomi")).toHaveValue("Con le nostre famiglie");
    const html = await (await page.request.get(`/frame/invito/${id}?open=1`)).text();
    expect(html).toContain("Con le nostre famiglie");
  });

  test("una pagina spenta sparisce dall'anteprima", async ({ page }) => {
    const id = await newDraft(page);
    await page.goto(`/area/inviti/${id}/modifica/pagine`);
    expect(await (await page.request.get(`/frame/invito/${id}`)).text()).toContain('data-section="faq"');
    await page.getByRole("switch", { name: "Mostra Domande frequenti" }).click();
    await waitSaved(page);
    expect(await (await page.request.get(`/frame/invito/${id}`)).text()).not.toContain('data-section="faq"');
  });

  test("con Essential le pagine Complete sono bloccate e l'inglese non si aggiunge", async ({ page }) => {
    const id = await newDraft(page, { tier: "Essential" });
    await expect(page.getByText("La versione Essential permette 1 lingua.")).toBeVisible();
    await expect(page.locator(".chip--add")).toHaveCount(0);
    await page.goto(`/area/inviti/${id}/modifica/pagine`);
    const gallery = page.getByRole("switch", { name: "Mostra Galleria foto" });
    await expect(gallery).toHaveAttribute("aria-checked", "false");
    await expect(gallery).toBeDisabled();
  });

  test("spostare il grande giorno sposta la cerimonia", async ({ page }) => {
    const id = await newDraft(page);
    await page.locator(".day-card.is-main input[type=date]").fill("2027-10-02");
    await waitSaved(page);
    const html = await (await page.request.get(`/frame/invito/${id}?open=1`)).text();
    expect(html).toContain("2 ottobre 2027");
  });

  test("traduzioni: i testi mancanti diminuiscono quando si traducono", async ({ page }) => {
    const id = await newDraft(page, { english: true });
    await page.goto(`/area/inviti/${id}/modifica/lingue`);
    const counter = page.getByText(/testi da tradurre in English/);
    const before = Number((await counter.textContent())!.match(/\d+/)![0]);
    await page.locator(".tr-item textarea").first().fill("Hello");
    await page.locator(".tr-item textarea").first().blur();
    await expect(counter).toHaveText(new RegExp(`^${before - 1} testi`));
    await waitSaved(page);
  });

  test("link: gli slug riservati e quelli presi non si possono usare", async ({ page }) => {
    const id = await newDraft(page);
    await page.goto(`/area/inviti/${id}/modifica/link`);
    const input = page.getByLabel("Indirizzo dell'invito");
    await input.fill("admin");
    await expect(page.locator("#slug-state")).toHaveText("Questo link non è disponibile.");
    await input.fill("giulia-e-marco-prova");
    await expect(page.locator("#slug-state")).toHaveText("Questo link non è disponibile.");
    await input.fill("a-");
    await expect(page.locator("#slug-state")).toContainText("Usate da 3 a 50 caratteri");
    const mine = `sara-tommaso-${Date.now()}`;
    await input.fill(mine);
    await expect(page.locator("#slug-state")).toHaveText("Libero. È vostro.");
    await page.getByRole("button", { name: "Salva il link" }).click();
    await expect(page.locator("#slug-state")).toHaveText("Link salvato.");
  });
});

test.describe("foto", () => {
  test("la foto caricata perde EXIF e GPS e la vede solo il proprietario", async ({ page, browser }) => {
    const id = await newDraft(page);
    await page.goto(`/area/inviti/${id}/modifica/foto`);
    // JPEG con posizione GPS e modello della fotocamera nei metadati.
    const jpeg = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: "#b9ae9a" } })
      .jpeg()
      .withExif({ IFD0: { Make: "Fotocamera di prova", Model: "X1" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "45/1 59/1 0/1" } })
      .toBuffer();
    expect((await sharp(jpeg).metadata()).exif).toBeTruthy();

    const story = page.locator("section", { hasText: "La nostra storia" }).first();
    await story.getByRole("button", { name: "Cambia" }).first().locator("xpath=following-sibling::input[1]").setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: jpeg });
    await waitSaved(page);
    const src = await story.locator("img").first().getAttribute("src");
    expect(src).toMatch(/^\/frame\/media\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/);

    const res = await page.request.get(src!);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/webp");
    const meta = await sharp(await res.body()).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(meta.width).toBeLessThanOrEqual(2000);

    // Un'altra coppia non la vede.
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await signIn(otherPage, uniqueEmail("altra"));
    await expect(otherPage).toHaveURL(/\/area$/);
    expect((await otherPage.request.get(src!)).status()).toBe(404);
    expect((await otherPage.request.get(`/frame/invito/${id}`)).status()).toBe(404);
    await other.close();
  });

  test("un file che non è una foto viene rifiutato", async ({ page }) => {
    const id = await newDraft(page);
    await page.goto(`/area/inviti/${id}/modifica/foto`);
    const story = page.locator("section", { hasText: "La nostra storia" }).first();
    await story.getByRole("button", { name: "Cambia" }).first().locator("xpath=following-sibling::input[1]")
      .setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<svg onload=alert(1)></svg>") });
    await expect(page.locator(".error")).toHaveText("Formato non supportato: usate JPG, PNG o WebP.");
  });
});

test.describe("anteprima", () => {
  test("filigrana, e senza accesso niente anteprima", async ({ page, request }) => {
    const id = await newDraft(page);
    await page.goto(`/area/inviti/${id}/anteprima`);
    const frame = page.frameLocator('iframe[title="Anteprima"]');
    await expect(frame.locator("[data-watermark]")).toBeAttached();
    await expect(frame.locator(".unfold-watermark span").first()).toHaveText("Anteprima");
    expect((await request.get(`/frame/invito/${id}`)).status()).toBe(401);
  });
});
