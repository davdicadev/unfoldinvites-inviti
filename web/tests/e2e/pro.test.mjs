// Unfold Pro: ingresso dello studio, nuovo invito, approvazione degli sposi, ospiti, pubblicazione, permessi.
import { test as nodeTest, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { BASE, chromium, MAILPIT, newPage, signIn, sql } from "./helpers.mjs";
import { rand, serveInvites } from "./inviti.mjs";

const PLANNER = `studio.${rand()}@unfold.test`;
const COUPLE = `sposi.${rand()}@unfold.test`;
const HELPER = `aiuto.${rand()}@unfold.test`;
const CODE = `STUDIO${rand().toUpperCase()}`;
let browser, invites, page, problems, couple, id, studio, link;
const SHOT = process.env.SHOT;
// Ogni passo continua dal precedente: se uno fallisce, i successivi si saltano subito.
let broken = null;
const test = (name, fn) =>
  nodeTest(name, async (t) => {
    if (broken) return t.skip(`dopo "${broken}"`);
    try {
      await fn(t);
    } catch (e) {
      broken = name;
      if (SHOT) await page.screenshot({ path: path.join(SHOT, "errore.png") }).catch(() => {});
      throw e;
    }
  });
/** Controlla che niente esca dallo schermo, da telefono e da computer. */
async function look(p, name) {
  const was = p.viewportSize();
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(150);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(over <= 0, `${name} a ${width}px sborda di ${over}px`);
    if (SHOT) await p.screenshot({ path: path.join(SHOT, `pro-${name}-${width}.png`), fullPage: true });
  }
  await p.setViewportSize(was);
}
async function mail(to, subject) {
  for (let i = 0; i < 40; i++) {
    const { messages = [] } = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json();
    const m = messages.find((x) => subject.test(x.Subject));
    if (m) return (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`)).json();
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`nessuna email ${subject} per ${to}`);
}

before(async () => {
  invites = await serveInvites(54390);
  browser = await chromium.launch();
  ({ page, problems } = await newPage(browser, { viewport: { width: 1440, height: 900 } }));
  page.setDefaultTimeout(10_000);
});
after(async () => {
  await browser?.close();
  invites?.close();
});

test("uno studio si presenta e aspetta l'approvazione", async () => {
  await page.goto(`${BASE}/pro`);
  await look(page, "accesso");
  await signIn(page, PLANNER, "/pro/benvenuto");
  await page.getByRole("button", { name: "Continua" }).click();
  await page.getByText("Scrivete il nome dello studio.").waitFor();
  await page.getByLabel("Nome dello studio").fill("Atelier Lago Eventi");
  await page.getByLabel("Zona in cui lavorate").fill("Lago di Como");
  await page.getByLabel("Il vostro nome").fill("Chiara");
  await look(page, "benvenuto");
  await page.getByRole("button", { name: "Continua" }).click();
  await page.waitForURL(/passo=firma/);
  await page.getByLabel("Il vostro sito").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Invia la richiesta" }).click();
  await page.getByText("Controllate l'indirizzo del sito.").waitFor();
  await page.getByLabel("Il vostro sito").fill("atelier.example");
  const png = await page.locator("svg").first().screenshot();
  await page.locator("#logo-file").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Cambiate il logo" }).waitFor();
  await look(page, "firma");
  await page.getByRole("button", { name: "Invia la richiesta" }).click();
  await page.getByRole("heading", { name: /Ci siamo quasi/ }).waitFor();
  await look(page, "attesa");
  studio = sql(`select id from studios where contact_email = '${PLANNER}'`);
  assert.equal(sql(`select status || ' ' || website || ' ' || (logo_path is not null) from studios where id = '${studio}'`), "pending https://atelier.example/ true");
  await page.goto(`${BASE}/pro/nuovo`);
  await page.waitForURL(`${BASE}/pro`);
});

test("da partner crea l'invito per una coppia con lo stesso editor", async () => {
  // L'approvazione dal backoffice è in admin.test.mjs.
  sql(`update studios set status = 'partner', partner_code = '${CODE}', partner_credits = 1 where id = '${studio}'`);
  await page.goto(`${BASE}/pro/nuovo`);
  await page.getByRole("button", { name: /Crea e apri l'editor/ }).click();
  await page.getByText("Manca qualcosa").waitFor();
  await page.getByLabel("Primo nome").fill("Sofia");
  await page.getByLabel("Secondo nome").fill("Matteo");
  await page.getByLabel("Data", { exact: true }).fill("2027-10-02");
  await page.getByLabel("Location").fill("Villa Pizzo");
  await page.getByLabel(/Email degli sposi/).fill(COUPLE);
  await page.getByRole("radio", { name: /Santorini/ }).click();
  await look(page, "nuovo");
  await page.getByRole("button", { name: /Crea e apri l'editor/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  assert.equal(sql(`select tier || ' ' || (owner_id is null) || ' ' || (studio_id = '${studio}') || ' ' || replies_to || ' ' || show_brand from invitations where id = '${id}'`), "complete true true both true");
  assert.equal(await page.getByRole("link", { name: /Pubblica/ }).first().getAttribute("href"), `/pro/matrimoni/${id}`);
  await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
  await page.waitForURL(`${BASE}/pro/matrimoni/${id}`);
});

test("gli sposi aprono il link senza account, commentano e approvano", async () => {
  await page.getByRole("button", { name: "Invia agli sposi" }).click();
  await page.getByRole("button", { name: "Ricorda agli sposi" }).waitFor();
  const m = await mail(COUPLE, /Sofia & Matteo/);
  link = m.Text.match(/https?:\/\/\S+\/app\/approva\/[a-z2-7]{32}/)[0];
  const token = link.split("/").pop();
  assert.equal(sql(`select count(*) from invitation_access where token_hash = '${token}'`), "0", "nel database c'è solo l'impronta");
  // Una foto caricata dal planner si vede dal link, e solo da quello
  await page.goto(`${BASE}/app/inviti/${id}/modifica/foto`);

  ({ page: couple } = await newPage(browser));
  couple.setDefaultTimeout(10_000);
  const res = await couple.goto(link);
  assert.equal(res.headers()["cache-control"], "private, no-store");
  await couple.getByRole("heading", { name: /eccolo/ }).waitFor();
  const frame = couple.frameLocator("iframe");
  await frame.locator(".unfold-brand-seal").waitFor();
  await look(couple, "approva");
  await couple.getByRole("button", { name: "Commenta" }).click();
  await couple.getByLabel("Su cosa").selectOption({ index: 2 });
  await couple.getByLabel("Cosa cambiereste").fill("L'aperitivo inizia alle 18:30.");
  await couple.getByRole("radio", { name: "Matteo" }).click();
  await look(couple, "commenta");
  await couple.getByRole("button", { name: "Manda il commento" }).click();
  await couple.getByRole("listitem").filter({ hasText: "18:30" }).waitFor();
  await mail(PLANNER, /hanno lasciato un commento/);

  await page.goto(`${BASE}/pro/matrimoni/${id}`);
  await page.getByText(/^Matteo su/).waitFor();
  await look(page, "matrimonio");
  assert.equal(await page.getByRole("button", { name: "Pubblica" }).count(), 0, "senza approvazione non si pubblica");
  await page.getByRole("button", { name: "Sistemato" }).click();
  await page.getByRole("button", { name: "Riapri" }).waitFor();

  await couple.getByRole("button", { name: "È perfetto, approviamo" }).click();
  await couple.getByRole("button", { name: "Confermate: lo approviamo" }).click();
  await couple.getByRole("heading", { name: /è tutto pronto/ }).waitFor();
  assert.equal(await couple.getByRole("button", { name: "Commenta" }).count(), 0);
  await look(couple, "approvato");
  await mail(PLANNER, /hanno approvato/);
  assert.equal((await couple.goto(`${BASE}/app/approva/${"a".repeat(32)}`)).status(), 200);
  await couple.getByRole("heading", { name: /non è più valido/ }).waitFor();
  assert.equal((await couple.request.get(`${BASE}/frame/approva/${"a".repeat(32)}`)).status(), 404);
});

test("elenco ospiti da Excel e risposte senza dati sanitari", async () => {
  await page.goto(`${BASE}/pro/matrimoni/${id}/ospiti`);
  await page.getByRole("button", { name: "Importa da Excel" }).click();
  await page.getByLabel("Scegliete il file").setInputFiles(path.join(import.meta.dirname, "fixtures/ospiti.xlsx"));
  await page.getByText("2 nuclei pronti, 6 persone").waitFor();
  await page.getByText("Righe da ricontrollare, non importate: 4").waitFor();
  await look(page, "importa");
  await page.getByRole("button", { name: "Aggiungi 2 nuclei" }).click();
  await page.getByText("2 nuclei aggiunti").waitFor();
  assert.equal(sql(`select string_agg(household_name || ':' || people_count || ':' || coalesce(table_label, '-'), ',' order by household_name) from guests where invitation_id = '${id}'`), "Famiglia Ferri:4:3,Zii di Sofia:2:-");
});

test("pubblica con un invito partner; la firma è nell'invito", async () => {
  const slug = `sofia-matteo-${rand()}`;
  sql(`update invitations set slug = '${slug}' where id = '${id}'`);
  await page.goto(`${BASE}/pro/matrimoni/${id}`);
  // Senza inviti partner non si pubblica: si dice subito a chi scrivere
  sql(`update studios set partner_credits = 0 where id = '${studio}'`);
  await page.reload();
  await page.getByRole("button", { name: "Pubblica" }).click();
  await page.getByText(/Non avete inviti partner disponibili/).waitFor();
  sql(`update studios set partner_credits = 1 where id = '${studio}'`);
  await page.reload();
  await page.getByRole("button", { name: "Pubblica" }).click();
  await page.getByText(/Usa il vostro ultimo invito partner/).waitFor();
  await page.getByRole("button", { name: "Pubblica" }).click();
  await page.getByRole("link", { name: "Apri l'invito" }).waitFor();
  assert.equal(sql(`select partner_credits from studios where id = '${studio}'`), "0");
  const html = await (await fetch(`${invites.origin}/${slug}`)).text();
  assert.match(html, /unfold-brand-seal/);
  const logo = html.match(/src="([^"]*\/b\/[^"]+\.webp)"/)[1];
  assert.equal((await fetch(new URL(logo, `${invites.origin}/${slug}`))).status, 200);
  // Ripubblicare non usa altri inviti
  await page.getByRole("button", { name: "Ripubblica" }).click();
  await page.getByText("L'invito è online").first().waitFor();
  assert.equal(sql(`select partner_credits from studios where id = '${studio}'`), "0");

  await invites.db.prepare("INSERT INTO rsvp_responses (id, invitation_id, name, days, companions, children, vegetarians, allergies, notes, lang, created_at, updated_at, attending, edit_token_hash, delete_after) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,'x','2028-01-01')").bind(crypto.randomUUID(), id, "Zia Paola", '{"main":true}', 1, 0, 1, "celiachia grave", "un abbraccio", "it", new Date().toISOString(), new Date().toISOString()).run();
  const res = await page.goto(`${BASE}/pro/matrimoni/${id}/ospiti`);
  await page.getByText("Zia Paola").first().waitFor();
  const source = (await res.text()) + (await page.content());
  assert.ok(!source.includes("celiachia") && !source.includes("un abbraccio"), "niente allergie né messaggi privati allo studio");
  const csv = await (await page.request.get(`${BASE}/api/inviti/${id}/catering?giorno=main`)).text();
  assert.match(csv, /Esigenze per la cucina/);
  await look(page, "ospiti");
});

test("le pagine dello studio, da telefono e da computer", async () => {
  for (const [name, url, text] of [
    ["oggi", "/pro", /Atelier Lago Eventi/],
    ["matrimoni", "/pro/matrimoni", /Sofia & Matteo/],
    ["calendario", "/pro/calendario", /Ottobre 2027/i],
    ["marchio", "/pro/marchio", /Curato da Atelier/],
    ["codice", "/pro/codice", new RegExp(CODE)],
    ["studio", "/pro/studio", /Profilo dello studio/],
  ]) {
    await page.goto(BASE + url);
    await page.getByText(text).filter({ visible: true }).first().waitFor();
    await look(page, name);
  }
  await page.goto(`${BASE}/pro/collaboratori`);
  await page.getByLabel("Email del collaboratore").fill(HELPER);
  await page.getByRole("radio", { name: "Sola lettura" }).click();
  await page.getByRole("button", { name: "Invita" }).click();
  await page.getByText("Invitato, non è ancora entrato").waitFor();
  await look(page, "collaboratori");
  await mail(HELPER, /vi aspetta su Unfold Pro/);
});

test("permessi: collaboratore in sola lettura, sposi, estranei", async () => {
  const helper = (await newPage(browser, { viewport: { width: 1440, height: 900 } })).page;
  await signIn(helper, HELPER, `/pro/matrimoni/${id}`);
  await helper.getByRole("heading", { name: "Sofia & Matteo" }).waitFor();
  assert.equal(await helper.getByRole("link", { name: "Modifica", exact: true }).count(), 0);
  await helper.goto(`${BASE}/app/inviti/${id}/modifica/giorni`);
  await helper.waitForURL(/\/anteprima$/);
  await helper.goto(`${BASE}/pro/matrimoni/${id}/ospiti`);
  assert.equal(await helper.getByRole("button", { name: "Aggiungi invitati" }).count(), 0);

  // Gli sposi, con la loro email: vedono l'invito e le risposte, non lo modificano né lo pubblicano
  await signIn(couple, COUPLE, "/app/inviti");
  await couple.getByRole("article", { name: "Sofia & Matteo" }).waitFor();
  await look(couple, "area-sposi");
  await couple.goto(`${BASE}/app/inviti/${id}/ospiti`);
  await couple.getByText("Zia Paola").first().waitFor();
  await couple.goto(`${BASE}/app/inviti/${id}/modifica/giorni`);
  await couple.waitForURL(/\/anteprima$/);
  assert.equal((await couple.goto(`${BASE}/pro/matrimoni/${id}`)).url(), `${BASE}/pro/benvenuto`);

  const stranger = (await newPage(browser)).page;
  await signIn(stranger, `estraneo.${rand()}@unfold.test`, "/app/inviti");
  for (const u of [`/app/inviti/${id}/ospiti`, `/app/inviti/${id}/modifica/giorni`, `/app/inviti/${id}/anteprima`]) assert.equal((await stranger.goto(BASE + u)).status(), 404, u);
  assert.equal((await stranger.request.get(`${BASE}/frame/invito/${id}`)).status(), 404);
  assert.deepEqual(problems, []);
});
