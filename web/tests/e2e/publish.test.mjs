// Passo Pubblica (D4-Pubblica): codice regalo con verifica immediata, pubblicazione su
// R2 (in locale la cartella PUBLISH_DIR), pagina Pubblicato, Ripubblica e cambio di indirizzo.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { BASE, chromium, newPage, signIn, sql } from "./helpers.mjs";

// Con next start i file vanno su disco (PUBLISH_DIR); sul simulatore di Cloudflare
// (E2E_BASE=http://localhost:8787) nel bucket R2 locale, letto dalla sua API.
const STORE = process.env.PUBLISH_DIR ?? path.resolve(import.meta.dirname, "../../.published");
const R2 = new URL(BASE).port === "8787" ? `${BASE}/cdn-cgi/local/explorer/api/r2/buckets/unfold-inviti-staging/objects/` : null;
async function readStore(key) {
  if (!R2) return readFileSync(path.join(STORE, key), "utf8");
  const res = await fetch(R2 + encodeURIComponent(key));
  assert.equal(res.status, 200, `nel bucket: ${key}`);
  return res.text();
}
async function inStore(key) {
  return R2 ? (await fetch(R2 + encodeURIComponent(key))).status === 200 : existsSync(path.join(STORE, key));
}

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
});

const rand = () => Math.random().toString(36).slice(2, 8).toUpperCase();

async function draft(page, email) {
  await signIn(page, email, "/app/inizia");
  await page.getByLabel("Primo nome").fill("Nora");
  await page.getByLabel("Secondo nome").fill("Elia");
  await page.getByLabel("Il giorno del sì").fill("2027-10-02");
  await page.getByLabel("Dove").fill("Spoleto");
  await page.getByRole("radio", { name: /^Essential/ }).click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  return page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
}

test("codice regalo: verifica immediata, pubblicazione, pagina Pubblicato e Ripubblica", async () => {
  const { page, problems, context } = await newPage(browser);
  const code = `UNFOLD-${rand()}`;
  const used = `UNFOLD-${rand()}`;
  sql(`insert into gift_codes (code, source, expires_at) values ('${code}', 'waitlist', now() + interval '30 days'), ('${used}', 'waitlist', now() + interval '30 days')`);
  sql(`update gift_codes set used_by = '11111111-1111-1111-1111-111111111111', used_at = now() where code = '${used}'`);

  const id = await draft(page, `pubblica-${Date.now()}@unfold.test`);
  const slug = `nora-elia-${rand().toLowerCase()}`;
  sql(`update invitations set slug = '${slug}' where id = '${id}'`);

  await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
  await page.getByRole("heading", { level: 1, name: "Mettete il sigillo" }).waitFor();
  assert.match(await page.getByText(/Pubblicando, l'invito va online su/).innerText(), new RegExp(`localhost:\\d+/${slug}`));
  assert.equal(await page.getByRole("tab", { name: "Ho un codice regalo" }).getAttribute("aria-selected"), "true");

  // "Non ce l'ho": lista d'attesa, niente pulsante Pubblica
  await page.getByRole("tab", { name: "Non ce l'ho" }).click();
  await page.getByRole("button", { name: "Entrate in lista d'attesa" }).click();
  await page.getByText("serve il consenso alla newsletter").waitFor();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Entrate in lista d'attesa" }).click();
  await page.getByText(/Siete in lista/).waitFor();
  assert.equal(await page.getByRole("button", { name: "Pubblica il nostro invito" }).count(), 0);
  await page.getByRole("tab", { name: "Ho un codice regalo" }).click();

  // Codice già usato e codice inesistente
  const field = page.getByRole("textbox", { name: "Codice regalo" });
  await field.fill(used.toLowerCase());
  await page.getByText("Questo codice è già stato usato.").waitFor();
  await field.fill("UNFOLD-NONESISTE");
  await page.getByText("Questo codice non esiste. Controllate di averlo scritto bene.").waitFor();
  assert.equal(sql(`select count(*) from invitations where id = '${id}' and unlocked_at is null`), "1");

  // Codice valido: messaggio, bozza Essential che passa a Complete
  await field.fill(code);
  await page.getByText("Invito Completo, in regalo dalla lista d'attesa.").waitFor();
  await page.getByText("La vostra bozza passa a Complete: tutte le sezioni, più il Save the Date e il 3D Pop-Up.").waitFor();
  await page.getByText("Save the Date e 3D Pop-Up con lo stesso design, inclusi").waitFor();
  assert.equal(sql(`select used_at is null from gift_codes where code = '${code}'`), "t", "la verifica non consuma il codice");

  await page.getByRole("button", { name: "Pubblica il nostro invito" }).click();
  await page.waitForURL(`${BASE}/app/inviti/${id}/pubblicato`);
  await page.getByRole("heading", { level: 1, name: "La busta è partita" }).waitFor();
  const link = page.getByRole("link", { name: new RegExp(`/${slug}$`) });
  assert.match(await link.getAttribute("href"), new RegExp(`/${slug}$`));
  assert.match(await page.getByRole("link", { name: "WhatsApp" }).getAttribute("href"), new RegExp(`^https://wa\\.me/\\?text=.*${slug}`));

  // Database: codice usato, invito online e Complete
  assert.equal(sql(`select used_by is not null and invitation_id = '${id}' from gift_codes where code = '${code}'`), "t");
  assert.equal(sql(`select status || ' ' || tier || ' ' || published_slug || ' ' || publish_count || ' ' || expires_at::date from invitations where id = '${id}'`), `published complete ${slug} 1 2028-10-02`);

  // Storage: puntatore, pagina senza filigrana, file del template
  const pointer = JSON.parse(await readStore(`s/${slug}.json`));
  assert.equal(pointer.invitation, id);
  const html = await readStore(`i/${id}/${pointer.version}/index.html`);
  assert.match(html, /Nora/);
  assert.doesNotMatch(html, /Anteprima · Unfold/);
  assert.match(html, /noindex/);
  const asset = html.match(/href="\/_u\/(t\/madreperla\/[^"]+\.css)"/)[1];
  assert.ok(await inStore(asset), `file del template copiato: ${asset}`);

  // Gli ospiti aprono l'invito su /<slug> (solo con il Worker degli inviti davanti all'app)
  if (R2) {
    const guest = await context.newPage();
    const failed = [];
    guest.on("response", (r) => r.status() >= 400 && failed.push(`${r.status()} ${r.url()}`));
    guest.on("console", (m) => m.type() === "error" && failed.push(m.text()));
    const res = await guest.goto(`${BASE}/${slug}`);
    assert.equal(res.status(), 200);
    assert.equal(res.headers()["x-robots-tag"], "noindex, nofollow");
    assert.match(await guest.title(), /Nora/);
    await guest.waitForLoadState("networkidle");
    assert.equal(await guest.locator(".watermark, [class*=watermark]").count(), 0, "niente filigrana");
    assert.deepEqual(failed, [], "tutti i file dell'invito si caricano");
    await guest.close();
  }

  // Ripubblica: stesso link, nessun altro codice, nuova versione
  await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
  await page.getByText(/L'invito è già online su/).waitFor();
  assert.equal(await page.getByRole("textbox", { name: "Codice regalo" }).count(), 0);
  await page.getByRole("button", { name: "Ripubblica l'invito" }).click();
  await page.waitForURL(`${BASE}/app/inviti/${id}/pubblicato`);
  assert.equal(sql(`select publish_count from invitations where id = '${id}'`), "2");
  assert.notEqual(JSON.parse(await readStore(`s/${slug}.json`)).version, pointer.version);

  // Nuovo indirizzo: il vecchio rimanda al nuovo
  const slug2 = `${slug}-bis`;
  sql(`update invitations set slug = '${slug2}' where id = '${id}'`);
  await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
  await page.getByRole("button", { name: "Ripubblica l'invito" }).click();
  await page.waitForURL(`${BASE}/app/inviti/${id}/pubblicato`);
  assert.deepEqual(JSON.parse(await readStore(`s/${slug}.json`)), { redirect: slug2 });
  assert.equal(JSON.parse(await readStore(`s/${slug2}.json`)).invitation, id);
  if (R2) {
    const res = await fetch(`${BASE}/${slug}`, { redirect: "manual" });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get("location"), `/${slug2}`);
  }

  assert.deepEqual(problems, []);
  await context.close();
});

test("senza indirizzo non si pubblica e il codice non si consuma", async () => {
  const { page, context } = await newPage(browser);
  const code = `UNFOLD-${rand()}`;
  sql(`insert into gift_codes (code, source, expires_at) values ('${code}', 'referral', now() + interval '30 days')`);
  const id = await draft(page, `pubblica-noslug-${Date.now()}@unfold.test`);
  await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
  await page.getByRole("textbox", { name: "Codice regalo" }).fill(code);
  await page.getByText("Invito Completo, in regalo da un'altra coppia.").waitFor();
  await page.getByRole("button", { name: "Pubblica il nostro invito" }).click();
  await page.getByText("Manca l'indirizzo dell'invito: sceglietelo nel passo Link.").waitFor();
  assert.equal(await page.getByRole("link", { name: "Scegliete l'indirizzo" }).getAttribute("href"), `/app/inviti/${id}/modifica/link`);
  assert.equal(sql(`select used_at is null from gift_codes where code = '${code}'`), "t");
  await context.close();
});

test("la pagina Pubblica di un invito altrui non si apre", async () => {
  const { page, context } = await newPage(browser);
  await signIn(page, `curioso-pubblica-${Date.now()}@unfold.test`);
  const res = await page.goto(`${BASE}/app/inviti/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/pubblica`);
  assert.equal(res.status(), 404);
  await context.close();
});
