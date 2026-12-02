import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { readOtp, signIn, totp, uniqueEmail } from "./helpers";

test.describe("accesso con codice via email", () => {
  test("una nuova coppia entra e arriva all'area clienti", async ({ page }) => {
    await signIn(page, uniqueEmail("nuova"));
    await expect(page).toHaveURL("http://localhost:3000/area");
    await expect(page.getByRole("heading", { name: "I vostri inviti" })).toBeVisible();
    await expect(page.getByText("Non avete ancora un invito")).toBeVisible();
  });

  test("un cliente vede solo i suoi inviti", async ({ page }) => {
    await signIn(page, "giulia.marco@esempio.test");
    await expect(page).toHaveURL("http://localhost:3000/area");
    const items = page.getByRole("listitem");
    await expect(items).toHaveCount(1);
    await expect(items.first()).toContainText("unfoldinvites.com/giulia-e-marco-prova");
  });

  test("un codice sbagliato mostra l'errore e non fa entrare", async ({ page }) => {
    const email = uniqueEmail("sbaglia");
    await page.goto("/accedi");
    const sentAt = new Date(Date.now() - 2000);
    await page.getByRole("textbox", { name: "Email" }).fill(email);
    await page.getByRole("button", { name: "Ricevete il codice" }).click();
    const real = await readOtp(email, sentAt);
    const wrong = real === "000000" ? "111111" : "000000";
    await page.getByRole("textbox", { name: "Codice di 6 cifre" }).fill(wrong);
    await page.getByRole("button", { name: "Entrate" }).click();
    await expect(page.locator(".error")).toContainText("non è giusto");
    await expect(page).toHaveURL(/\/accedi\/codice/);
  });

  test("un'email non valida viene segnalata", async ({ page }) => {
    await page.goto("/accedi");
    await page.getByRole("textbox", { name: "Email" }).fill("giulia@");
    await page.getByRole("button", { name: "Ricevete il codice" }).click();
    await expect(page.locator(".error")).toContainText("Controllate l'indirizzo email");
  });

  test("l'area clienti senza accesso porta al login e poi torna indietro", async ({ page }) => {
    await page.goto("/area");
    await expect(page).toHaveURL(/\/accedi\?next=%2Farea/);
  });

  test("il parametro next non porta fuori dal sito", async ({ page }) => {
    await signIn(page, uniqueEmail("redirect"), "/accedi?next=//esempio.com/rubare");
    await expect(page).toHaveURL(/localhost:3000\/area$/);
  });

  test("dopo l'uscita l'area clienti non è più visibile", async ({ page }) => {
    await signIn(page, uniqueEmail("esce"));
    await expect(page).toHaveURL("http://localhost:3000/area");
    await page.getByRole("button", { name: "Esci" }).click();
    await expect(page).toHaveURL("http://localhost:3000/");
    await page.goto("/area");
    await expect(page).toHaveURL(/\/accedi/);
  });
});

test.describe("backoffice", () => {
  test("un cliente non vede il backoffice", async ({ page }) => {
    await signIn(page, uniqueEmail("curioso"));
    await expect(page).toHaveURL("http://localhost:3000/area");
    const res = await page.goto("/admin/verifica");
    expect(res?.status()).toBe(404);
  });

  test("l'admin configura la verifica in due passaggi ed entra", async ({ page }) => {
    await signIn(page, "admin@unfold.test", "/accedi?next=/admin");
    // Senza secondo passaggio /admin porta alla verifica.
    await expect(page).toHaveURL(/\/admin\/verifica$/);
    await expect(page.getByRole("img", { name: "QR code per l'app di autenticazione" })).toBeVisible();
    const secret = (await page.getByTestId("totp-secret").textContent())!.trim();
    // La chiave serve anche agli altri test del backoffice (staffSignIn).
    mkdirSync("test-results", { recursive: true });
    writeFileSync("test-results/.totp-admin@unfold.test", secret);

    await page.getByRole("textbox", { name: "Codice dell'app" }).fill("000000");
    await page.getByRole("button", { name: "Verifica" }).click();
    await expect(page.locator(".error")).toContainText("Codice non valido");

    await page.getByRole("textbox", { name: "Codice dell'app" }).fill(totp(secret));
    await page.getByRole("button", { name: "Verifica" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Panoramica" })).toBeVisible();
    // Con la verifica completata il database mostra i dati di tutti (1 invito pubblicato nel seed).
    await expect(page.getByTestId("kpi").first()).toHaveText("1");

    // Codici regalo monouso generati dal backoffice.
    await page.getByRole("navigation", { name: "Backoffice" }).getByRole("link", { name: "Codici regalo" }).click();
    await page.getByLabel("Quanti").fill("3");
    await page.getByLabel("Nota interna").fill("Coppie di prova");
    await page.getByRole("button", { name: "Genera 3 codici" }).click();
    const codes = (await page.getByTestId("new-codes").textContent())!.split("\n");
    expect(codes).toHaveLength(3);
    for (const c of codes) expect(c).toMatch(/^UNF-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    await expect(page.getByRole("cell", { name: codes[0] })).toBeVisible();

    // Prezzi: Complete in sconto, visibile subito sul sito con il listino barrato.
    await page.goto("/admin/prezzi");
    const complete = page.getByRole("form", { name: "Invito · Complete" });
    await complete.getByLabel("Prezzo scontato").fill("89");
    await complete.getByLabel("Etichetta dello sconto").fill("Offerta di primavera");
    await expect(complete.locator(".price-card__preview")).toContainText("Offerta di primavera");
    await complete.getByRole("button", { name: "Salva" }).click();
    await expect(complete.getByRole("status")).toHaveText("Salvato");
    await page.goto("/catalogo/madreperla");
    const tier = page.getByTestId("tier-complete");
    await expect(tier.locator("s")).toContainText("119");
    await expect(tier.locator(".price__now")).toContainText("89");
    await expect(tier).toContainText("Offerta di primavera");
    await expect(tier).toContainText("−25%");
    // Essential resta a prezzo pieno.
    await expect(page.getByTestId("tier-essential").locator("s")).toHaveCount(0);
    // Un prezzo scontato più alto del listino non si salva.
    await page.goto("/admin/prezzi");
    await page.getByRole("form", { name: "Invito · Essential" }).getByLabel("Prezzo scontato").fill("99");
    await page.getByRole("form", { name: "Invito · Essential" }).getByRole("button", { name: "Salva" }).click();
    await expect(page.getByRole("form", { name: "Invito · Essential" }).locator(".error")).toContainText("più bassi del listino");
    // Solo il Save the Date ha il prezzo per chi ha l'invito Complete.
    await expect(page.getByRole("form", { name: "Save the Date", exact: true }).getByLabel("Prezzo con l'invito Complete")).toHaveValue("29");
    await expect(page.getByRole("form", { name: "Invito · Complete" }).getByLabel("Prezzo con l'invito Complete")).toHaveCount(0);
  });
});

test.describe("sicurezza e lingue", () => {
  test("le pagine hanno gli header di sicurezza", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("'strict-dynamic'");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["strict-transport-security"]).toContain("max-age=");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("la CSP non blocca nulla nella pagina di accesso", async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) violations.push(m.text()); });
    await page.goto("/accedi");
    await page.getByRole("textbox", { name: "Email" }).fill("x@");
    await page.getByRole("button", { name: "Ricevete il codice" }).click();
    await expect(page.locator(".error")).toBeVisible();
    expect(violations).toEqual([]);
  });

  test("l'inglese è predisposto con il prefisso /en", async ({ page }) => {
    await page.goto("/en/accedi");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "Let's start with your email" })).toBeVisible();
  });
});
