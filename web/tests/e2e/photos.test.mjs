// Passo Foto: caricamento sicuro (ricodifica, niente EXIF/GPS), permessi, cancellazione.
// Servono Supabase locale e l'app avviata su :3000.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { BASE, chromium, newPage, signIn, sql } from "./helpers.mjs";
import { rand, STORE } from "./inviti.mjs";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

let browser;
let photo;
before(async () => {
  browser = await chromium.launch();
  // Foto finta da telefono: 3000×2000, con marca, modello e coordinate GPS nell'EXIF.
  const w = 3000, h = 2000;
  const raw = Buffer.alloc(w * h * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = (i * 31 + ((i / 3000) | 0) * 17) % 256;
  photo = await sharp(raw, { raw: { width: w, height: h, channels: 3 } })
    .jpeg({ quality: 90 })
    .withExif({ IFD0: { Make: "TelefonoSegreto", Model: "Prova" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "45/1 59/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "9/1 15/1 0/1" } })
    .toBuffer();
});
after(async () => {
  await browser?.close();
});

const saved = (page) => page.locator('[role="status"][data-status="saved"]').waitFor();

async function draftOnPhotos(page) {
  await signIn(page, `foto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Primo nome").fill("Elena");
  await page.getByLabel("Secondo nome").fill("Tommaso");
  await page.getByLabel("Il giorno del sì").fill("2027-07-10");
  await page.getByLabel("Dove").fill("Verona, Valpolicella");
  await page.getByRole("radio", { name: /^Complete/ }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  // Il vecchio passo Foto rimanda alle Sezioni: le foto si scelgono dentro ogni sezione.
  await page.goto(`${BASE}/app/inviti/${id}/modifica/foto`);
  await page.waitForURL(/\/modifica\/sezioni$/);
  return id;
}

/** Apre la sezione e restituisce il riquadro delle sue foto. */
async function openPhotos(page, name) {
  const row = page.locator("ol > li button[aria-expanded]", { hasText: name }).first();
  if ((await row.getAttribute("aria-expanded")) !== "true") await row.click();
  const panel = page.locator(`#${await row.getAttribute("aria-controls")}`);
  const slot = panel.getByRole("group", { name: "Foto" });
  await slot.waitFor();
  return slot;
}

test("una foto caricata arriva ricodificata, senza GPS, e si vede nell'anteprima", async () => {
  const { page, problems, context } = await newPage(browser);
  const id = await draftOnPhotos(page);
  const story = await openPhotos(page, "La nostra storia");

  // Sostituisco la prima foto di esempio della storia
  const chooser = page.waitForEvent("filechooser");
  await story.getByRole("button", { name: "Sostituisci la foto 1" }).click();
  await (await chooser).setFiles({ name: "IMG_0001.jpg", mimeType: "image/jpeg", buffer: photo });
  const thumb = story.locator("li").first().locator("img");
  await story.locator('li img[src^="/frame/media/"]').first().waitFor();
  await saved(page);
  assert.equal(await story.getByLabel(/Descrizione della foto/).first().inputValue(), "Foto di Elena e Tommaso");
  assert.equal(await story.locator("li").first().getByText("Esempio").count(), 0);

  // Il file salvato: WebP, al massimo 1600 px e 200 KB, senza EXIF
  const src = await thumb.getAttribute("src");
  const res = await page.request.get(`${BASE}${src}`);
  assert.equal(res.status(), 200);
  assert.equal(res.headers()["content-type"], "image/webp");
  const body = await res.body();
  const meta = await sharp(body).metadata();
  assert.equal(meta.format, "webp");
  assert.ok(Math.max(meta.width, meta.height) <= 1600 && Math.abs(meta.width / meta.height - 1.5) < 0.01);
  assert.ok(body.length <= 200 * 1024, `troppo grande: ${body.length}`);
  assert.equal(meta.exif, undefined);
  assert.equal(body.includes(Buffer.from("TelefonoSegreto")), false);

  // Anteprima: la foto c'è
  const preview = await context.newPage();
  await preview.goto(`${BASE}/frame/invito/${id}?open=1`);
  assert.ok((await preview.locator(`img[src="${src}"], img[data-src="${src}"]`).count()) >= 1, "foto nell'anteprima");

  // Un altro utente non la vede
  const other = await newPage(browser);
  await signIn(other.page, `curioso-${Date.now()}@unfold.test`);
  assert.equal((await other.page.request.get(`${BASE}${src}`)).status(), 404);
  await other.context.close();

  // Ricaricando resta; tolta, sparisce anche dallo storage
  await page.reload();
  await openPhotos(page, "La nostra storia");
  assert.equal(await story.locator("li").first().locator("img").getAttribute("src"), src);
  await story.getByRole("button", { name: "Togli la foto 1" }).click();
  await saved(page);
  assert.equal((await page.request.get(`${BASE}${src}`)).status(), 404, "la foto tolta è cancellata");
  assert.deepEqual(problems, []);
  await context.close();
});

test("galleria: le foto nuove prendono il posto degli esempi; file non validi rifiutati", async () => {
  const { page, context } = await newPage(browser);
  const id = await draftOnPhotos(page);
  const gallery = await openPhotos(page, "Galleria foto");
  assert.match(await gallery.innerText(), /0 di 12/i);

  const chooser = page.waitForEvent("filechooser");
  await gallery.getByRole("button", { name: "Aggiungi foto" }).click();
  const small = await sharp({ create: { width: 900, height: 1200, channels: 3, background: "#c9d6cd" } }).png().toBuffer();
  await (await chooser).setFiles([
    { name: "a.png", mimeType: "image/png", buffer: small },
    { name: "b.png", mimeType: "image/png", buffer: small },
  ]);
  await gallery.getByText(/^2 di 12$/i).waitFor();
  await saved(page);
  const srcs = await gallery.locator("li img").evaluateAll((els) => els.map((e) => e.getAttribute("src")));
  assert.equal(srcs.length, 12, "sempre 12 posti: 2 nostre + 10 esempi");
  assert.ok(srcs[0].startsWith("/frame/media/") && srcs[1].startsWith("/frame/media/"));

  // Un file che non è una foto: errore chiaro, niente caricato
  const chooser2 = page.waitForEvent("filechooser");
  await gallery.getByRole("button", { name: "Aggiungi foto" }).click();
  await (await chooser2).setFiles({ name: "finta.jpg", mimeType: "image/jpeg", buffer: Buffer.from("non sono una foto") });
  await gallery.getByRole("alert").filter({ hasText: "Questo file non si apre" }).waitFor();
  assert.match(await gallery.innerText(), /2 di 12/i);

  // Il server da solo: altra origine rifiutata, contenuto falso rifiutato
  const fake = { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from("finto")]) };
  const cross = await page.request.post(`${BASE}/api/inviti/${id}/foto`, { multipart: { file: fake }, headers: { origin: "https://evil.example" } });
  assert.equal(cross.status(), 403);
  const bad = await page.request.post(`${BASE}/api/inviti/${id}/foto`, { multipart: { file: fake }, headers: { origin: BASE } });
  assert.equal(bad.status(), 415);
  const svg = await page.request.post(`${BASE}/api/inviti/${id}/foto`, { multipart: { file: { name: "x.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>") } }, headers: { origin: BASE } });
  assert.equal(svg.status(), 415);
  await context.close();
});

test("non si caricano foto nell'invito di un altro", async () => {
  const { page, context } = await newPage(browser);
  await signIn(page, `intruso-${Date.now()}@unfold.test`);
  const res = await page.request.post(`${BASE}/api/inviti/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/foto`, {
    multipart: { file: { name: "a.jpg", mimeType: "image/jpeg", buffer: photo } },
    headers: { origin: BASE },
  });
  assert.equal(res.status(), 404);
  await context.close();
});

test("sezione libera: la foto si carica dentro la sezione, niente campo di testo", async () => {
  const { page, problems, context } = await newPage(browser);
  await draftOnPhotos(page);
  await page.getByRole("button", { name: /Aggiungi una sezione/ }).click();
  await page.locator("#aggiungi-sezione").getByRole("button", { name: /Sezione libera/ }).click();
  const free = await openPhotos(page, "Sezione libera");
  const panel = free.locator("xpath=ancestor::*[starts-with(@id,'sezione-')][1]");
  assert.equal(await panel.getByRole("textbox", { name: /^Foto$/ }).count(), 0);
  const chooser = page.waitForEvent("filechooser");
  await free.getByRole("button", { name: "Scegli una foto" }).click();
  await (await chooser).setFiles({ name: "IMG.jpg", mimeType: "image/jpeg", buffer: photo });
  await free.locator('li img[src^="/frame/media/"]').waitFor();
  await saved(page);
  assert.deepEqual(problems, []);
  await context.close();
});

test("pubblica e ripubblica: la foto va online e, tolta dall'invito, si cancella anche dalle copie pubblicate", async () => {
  const { page, context } = await newPage(browser);
  const id = await draftOnPhotos(page);
  const story = await openPhotos(page, "La nostra storia");
  const chooser = page.waitForEvent("filechooser");
  await story.getByRole("button", { name: "Sostituisci la foto 1" }).click();
  await (await chooser).setFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: photo });
  const img = story.locator('li img[src^="/frame/media/"]').first();
  await img.waitFor();
  await saved(page);
  const file = path.join(STORE, "p", (await img.getAttribute("src")).replace("/frame/media/", ""));
  sql(`update invitations set slug = 'foto-${rand()}', unlocked_at = now() where id = '${id}'`);
  const publish = async (name) => {
    await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
    await page.getByRole("button", { name }).click();
    await page.waitForURL(`${BASE}/app/inviti/${id}/pubblicato`);
  };
  await publish("Pubblica il nostro invito");
  assert.ok(existsSync(file), "copia pubblicata");
  // Foto di un altro invito nei contenuti, scritta senza passare dall'editor: non si pubblica
  const src = `upload://${path.relative(path.join(STORE, "p"), file)}`;
  sql(`update invitations set content = replace(content::text, '${src}', '${src.replace(id, "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb")}')::jsonb where id = '${id}'`);
  await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
  await page.getByRole("button", { name: "Ripubblica l'invito" }).click();
  await page.locator('[role="alert"]').filter({ hasText: /\S/ }).first().waitFor();
  assert.ok(existsSync(file), "l'invito online non cambia");
  // Tolta la foto
  sql(`update invitations set content = replace(content::text, '${src.replace(id, "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb")}', 'assets/demo/storia-1.webp')::jsonb where id = '${id}'`);
  await publish("Ripubblica l'invito");
  await publish("Ripubblica l'invito");
  assert.ok(!existsSync(file), "foto cancellata");
  assert.equal(readdirSync(path.join(STORE, "i", id)).filter((v) => readdirSync(path.join(STORE, "i", id, v)).length).length, 2, "restano solo le ultime due versioni delle pagine");
  await context.close();
});
