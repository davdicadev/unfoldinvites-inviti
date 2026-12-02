import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { signIn, staffSignIn, uniqueEmail } from "./helpers";

const WORKER = "http://localhost:8787";
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

/** Una coppia nuova pubblica un invito Complete con un codice di prova. */
async function publishedInvitation(browser: Browser, code: string) {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, uniqueEmail("bo"), "/accedi?next=/area/nuovo?template=madreperla");
  await page.getByLabel("Primo nome").fill("Irene");
  await page.getByLabel("Secondo nome").fill("Matteo");
  await page.getByLabel("Il grande giorno").fill("2027-09-12");
  await page.getByRole("button", { name: "Create la bozza" }).click();
  await expect(page).toHaveURL(/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)![1];
  const slug = `irene-matteo-${Date.now().toString(36)}`;
  await page.goto(`/area/inviti/${id}/modifica/link`);
  await page.getByLabel("Indirizzo dell'invito").fill(slug);
  await page.getByRole("button", { name: "Salva il link" }).click();
  await expect(page.locator("#slug-state")).toHaveText("Link salvato.");
  await page.goto(`/area/inviti/${id}/pubblica`);
  await page.getByLabel("Codice regalo").fill(code);
  await page.getByRole("button", { name: "Pubblicate ora" }).click();
  await page.getByRole("button", { name: "Pubblica comunque" }).click();
  await expect(page).toHaveURL(/pubblicato$/);
  return { page, id, slug };
}

async function lastEmail(to: string): Promise<{ Subject: string; Text: string }> {
  for (let i = 0; i < 40; i++) {
    const list = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json();
    const id = list.messages?.[0]?.ID;
    if (id) return (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Nessuna email per ${to}`);
}

// Un solo login per ruolo (i codici di accesso hanno un limite per indirizzo).
test.describe.configure({ mode: "serial" });
let admin: Page;
let collab: Page;

test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  admin = await (await browser.newContext()).newPage();
  await staffSignIn(admin, "admin@unfold.test");
  collab = await (await browser.newContext()).newPage();
  await staffSignIn(collab, "collaboratrice@unfold.test");
});

test("una coppia si candida, la collaboratrice approva e i codici arrivano per email", async ({ page }) => {
  const email = uniqueEmail("candidati");
  await page.goto("/candidatura");
  await page.getByLabel("I vostri nomi").fill("Bea e Nico");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Data del matrimonio").fill("2027-05-15");
  await page.getByLabel("Luogo").fill("Toscana");
  // Senza consenso non parte.
  await page.getByRole("button", { name: "Inviate la candidatura" }).click();
  await expect(page.locator(".error")).toContainText("consenso");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Inviate la candidatura" }).click();
  await expect(page.getByTestId("apply-done")).toContainText("Candidatura ricevuta");

  // La collaboratrice vede la candidatura e la approva.
  await collab.goto(`/admin/candidature?q=${encodeURIComponent(email)}`);
  await collab.getByRole("link", { name: "Bea e Nico" }).click();
  const detail = collab.getByTestId("application-detail");
  await expect(detail).toContainText("Toscana");
  await detail.getByRole("button", { name: "Approva e invia i codici" }).click();
  await expect(detail.getByRole("status")).toHaveText("Approvata: i codici sono partiti per email.");

  const mail = await lastEmail(email);
  expect(mail.Subject).toBe("I vostri codici regalo Unfold");
  const codes = mail.Text.match(/UNF-[A-Z2-9]{4}-[A-Z2-9]{4}/g)!;
  expect(codes).toHaveLength(2);
  await collab.goto(`/admin/candidature?stato=approved&q=${encodeURIComponent(email)}`);
  await expect(collab.getByTestId("application-detail")).toContainText(codes[0]);

  // Assistenza: niente prezzi, catalogo in sola lettura, niente nuovi codici.
  const nav = collab.getByRole("navigation", { name: "Backoffice" });
  await expect(nav.getByRole("link", { name: "Prezzi e sconti" })).toHaveCount(0);
  expect((await collab.goto("/admin/prezzi"))?.status()).toBe(404);
  await collab.goto("/admin/catalogo");
  await expect(collab.getByText("le modifiche le fa l'admin")).toBeVisible();
  await expect(collab.getByRole("switch")).toHaveCount(0);
  await collab.goto("/admin/codici");
  await expect(collab.getByRole("button", { name: /Genera/ })).toHaveCount(0);
});

test("la coppia lascia una recensione con video, lo staff la pubblica in home", async ({ browser }) => {
  const { page } = await publishedInvitation(browser, "UNF-TEST-0008");
  await page.goto("/area");
  await page.getByRole("link", { name: "Recensione" }).click();
  await page.getByRole("radio", { name: "4 stelle" }).click();
  await page.getByLabel("La vostra recensione").fill("Gli ospiti l'hanno aperto tutti la sera stessa.");
  await page.getByLabel("Video (facoltativo)").setInputFiles({ name: "saluto.mp4", mimeType: "video/mp4", buffer: Buffer.alloc(2048, 1) });
  await page.getByRole("button", { name: "Inviate la recensione" }).click();
  await expect(page.getByTestId("review-done")).toContainText("in attesa di approvazione");

  await admin.goto("/admin/recensioni");
  const card = admin.getByTestId("review").filter({ hasText: "la sera stessa" });
  await expect(card.locator("video")).toHaveCount(1);
  await card.getByRole("button", { name: "Pubblica" }).click();
  await expect(card).toHaveCount(0);
  await admin.goto("/admin/recensioni?stato=approved");
  const published = admin.getByTestId("review").filter({ hasText: "la sera stessa" });
  await published.getByRole("button", { name: "Metti in home" }).click();
  await expect(published).toContainText("In home dal");

  // Sulla home, anche per chi non è collegato, con il video.
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto("/");
  const home = visitor.getByTestId("home-review").filter({ hasText: "la sera stessa" });
  await expect(home).toContainText("Irene e Matteo");
  await expect(home.locator("video")).toHaveAttribute("src", /review-videos/);
});

test("l'admin ritira un invito e lo rimette online", async ({ browser, request }) => {
  const { slug } = await publishedInvitation(browser, "UNF-TEST-0009");
  await admin.goto(`/admin/inviti?q=${slug}`);
  await admin.getByRole("link", { name: "Irene e Matteo" }).click();
  await admin.getByRole("button", { name: "Ritira l'invito…" }).click();
  await admin.getByLabel("Motivo (finisce nel registro)").fill("prova automatica");
  await admin.getByRole("button", { name: "Ritira adesso" }).click();
  await expect(admin.getByTestId("suspended")).toContainText("prova automatica");
  const down = await request.get(`${WORKER}/${slug}`);
  expect(down.status()).toBe(410);
  expect(await down.text()).toContain("Questo invito non è disponibile");

  await admin.getByRole("button", { name: "Rimetti online" }).click();
  await expect(admin.getByTestId("suspended")).toHaveCount(0);
  expect((await request.get(`${WORKER}/${slug}`)).status()).toBe(200);

  // Tutto nel registro: le ultime 24 ore in panoramica.
  await admin.goto("/admin");
  await expect(admin.getByText(`Invito ritirato: /${slug}`)).toBeVisible();
  await expect(admin.getByText(`Invito di nuovo online: /${slug}`)).toBeVisible();
});

test("panoramica: percorso del wizard e click su Acquista", async () => {
  await admin.goto("/admin?periodo=tutto");
  const funnel = admin.getByTestId("funnel");
  await expect(funnel.locator('[data-step="template"] .funnel__n')).not.toHaveText("0");
  await expect(funnel.locator('[data-step="pubblicato"] .funnel__n')).not.toHaveText("0");
  await expect(admin.getByTestId("clicks")).toContainText("Madreperla");
});

test("template e musica: l'admin nasconde un template e carica un brano", async ({ page }) => {
  await admin.goto("/admin/catalogo");
  const std = admin.getByTestId("tpl-madreperla-std");
  await std.getByRole("switch").click();
  await expect(std).toContainText("Nascosto");
  await page.goto("/catalogo");
  await expect(page.getByTestId("template-madreperla-std")).toHaveCount(0);
  await std.getByRole("switch").click();
  await expect(std).toContainText("Visibile");

  await admin.getByLabel("File MP3 (max 20 MB)").setInputFiles(path.resolve(__dirname, "../../../../supabase/storage/music/prima-luce.mp3"));
  await admin.getByLabel("Titolo").fill("Ultimo ballo");
  await admin.getByLabel("Atmosfera").fill("Festa");
  await admin.getByRole("button", { name: "Carica il brano" }).click();
  await expect(admin.getByText("Brano caricato.")).toBeVisible();
  await expect(admin.getByTestId("track").filter({ hasText: "Ultimo ballo" })).toBeVisible();
});

test("codici: filtri ed export", async () => {
  await admin.goto("/admin/codici?stato=used");
  await expect(admin.getByTestId("code-row").first()).toContainText("Usato");
  const csv = await admin.request.get("/admin/codici/export?stato=free");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(await csv.text()).toContain('"libero"');
});
