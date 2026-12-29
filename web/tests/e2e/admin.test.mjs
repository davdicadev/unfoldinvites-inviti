// Fase 4: accesso con app di verifica, codici regalo, coda, pareri, catalogo e ripubblicazione.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { BASE, chromium, MAILPIT, newPage, readCode, signIn, sql } from "./helpers.mjs";
import { publishInvite, rand, serveInvites, STORE } from "./inviti.mjs";

const ADMIN = `admin.${rand()}@unfold.test`;
const WAITING = `coda.${rand()}@unfold.test`;
let browser, invites, page, problems, secret;

/** Codice TOTP (RFC 6238) come quello dell'app sul telefono. */
function totp(key) {
  const bits = [...key.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const bytes = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const step = Buffer.alloc(8);
  step.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac("sha1", bytes).update(step).digest();
  return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1e6).padStart(6, "0");
}
const shot = (name) => process.env.SHOT && page.screenshot({ path: path.join(process.env.SHOT, `admin-${name}.png`), fullPage: true });
const section = (name) => page.getByRole("navigation", { name: "Backoffice" }).getByRole("link", { name }).click();

before(async () => {
  invites = await serveInvites(54394);
  browser = await chromium.launch();
  sql(`insert into waitlist_entries (email, name, wedding_month, wedding_year, source, confirmed_at) values ('${WAITING}', 'Prima della Coda', 1, 2025, 'instagram', now())`);
  ({ page, problems } = await newPage(browser, { viewport: { width: 1440, height: 900 }, acceptDownloads: true }));
});
after(async () => {
  sql(`delete from waitlist_entries where email = '${WAITING}'`);
  await browser?.close();
  invites?.close();
});

test("accesso: niente account nuovi, sposi fuori, admin solo con l'app di verifica", async () => {
  // Un indirizzo sconosciuto non crea un account e non lo si capisce dalla pagina
  const unknown = `nessuno.${rand()}@unfold.test`;
  await page.goto(`${BASE}/admin/codici`);
  await page.getByLabel("La vostra email").fill(unknown);
  await page.getByRole("button", { name: "Ricevi il codice" }).click();
  await page.getByRole("heading", { name: "Controllate la posta" }).waitFor();
  assert.equal(sql(`select count(*) from auth.users where email = '${unknown}'`), "0");

  // Una coppia entra nell'app ma non nel backoffice
  await signIn(page, ADMIN, "/app/inizia");
  await page.goto(`${BASE}/admin`);
  await page.getByRole("heading", { name: "Accesso riservato" }).waitFor();
  assert.equal((await page.request.get(`${BASE}/api/admin/codici`)).status(), 403);

  // Admin: codice via email, poi collegamento dell'app
  sql(`update profiles set role = 'admin' where id = (select id from auth.users where email = '${ADMIN}')`);
  await page.getByRole("button", { name: "Entrate con un'altra email" }).click();
  // Supabase non rimanda un codice prima di 30 secondi.
  sql(`update auth.users set recovery_sent_at = now() - interval '2 minutes', confirmation_sent_at = now() - interval '2 minutes' where email = '${ADMIN}'`);
  const since = Date.now() - 500;
  await page.getByLabel("La vostra email").fill(ADMIN);
  await page.getByRole("button", { name: "Ricevi il codice" }).click();
  await page.getByRole("heading", { name: "Controllate la posta" }).waitFor();
  await page.getByLabel("Cifra 1 di 6").fill(await readCode(ADMIN, { after: since }));
  await page.getByRole("heading", { name: "Collegate l'app di verifica" }).waitFor();
  assert.equal((await page.request.get(`${BASE}/api/admin/codici`)).status(), 403, "con la sola email non basta");
  await shot("app");
  secret = await page.locator("code").innerText();
  await page.getByLabel("Cifra 1 di 6").fill("000000");
  await page.getByText("Codice non valido").waitFor();
  await page.getByLabel("Cifra 1 di 6").fill(totp(secret));
  await page.getByRole("heading", { name: "Come va il lancio" }).waitFor();
  await shot("panoramica");
});

test("coda: il codice parte per email e la coppia esce dall'attesa", async () => {
  const row = page.getByRole("row", { name: new RegExp(WAITING) });
  await row.getByRole("button", { name: "Invia codice" }).click();
  await row.waitFor({ state: "detached" });
  const code = sql(`select g.code from gift_codes g join waitlist_entries w on w.gift_code_id = g.id where w.email = '${WAITING}'`);
  let mail;
  for (let i = 0; i < 20 && !mail; i++) {
    const { messages } = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${WAITING}"`)}`)).json();
    mail = messages[0] && (await (await fetch(`${MAILPIT}/api/v1/message/${messages[0].ID}`)).json());
    if (!mail) await new Promise((r) => setTimeout(r, 250));
  }
  // In locale senza Brevo l'email può restare nei log: in quel caso basta il codice creato.
  if (mail) assert.ok(mail.Text.includes(code));
  assert.match(code, /^UNFOLD-/);
  await section("Lista d'attesa");
  await page.getByRole("row", { name: new RegExp(WAITING) }).getByText("Codice inviato").waitFor();
  await page.getByRole("button", { name: "Aggiorna da Brevo" }).click();
  await page.getByText("Lista Brevo non collegata in questo ambiente.").waitFor();
  await shot("lista");
});

test("wedding planner: approvazione con codice e inviti partner, aggiunta, sospensione", async () => {
  const name = `Studio Prova ${rand()}`;
  const mail = `planner.${rand()}@unfold.test`;
  const code = `PROVA${rand().toUpperCase()}`;
  sql(`insert into studios (name, contact_email, zone, created_by) select '${name}', '${mail}', 'Umbria', id from profiles where role = 'couple' limit 1`);
  const state = () => sql(`select status || ' ' || coalesce(partner_code, '-') || ' ' || partner_credits from studios where name = '${name}'`);
  await page.goto(`${BASE}/admin/planner`);
  const request = page.getByRole("article").filter({ hasText: name });
  await request.getByLabel("Codice partner").fill(code);
  assert.equal(await request.getByLabel("Inviti partner").inputValue(), "0", "nessun invito gratuito di partenza");
  await request.getByLabel("Inviti partner").fill("4");
  await request.getByRole("button", { name: "Approva come partner" }).click();
  const row = page.getByRole("row", { name: new RegExp(name) });
  await row.getByText(code).waitFor();
  assert.equal(state(), `partner ${code} 4`);
  await row.getByLabel(/Inviti da aggiungere/).fill("3");
  await row.getByRole("button", { name: "Aggiungi" }).click();
  await row.getByText("7 di 7").waitFor();
  await shot("planner");
  await row.getByRole("button", { name: "Sospendi" }).click();
  await row.getByRole("button", { name: "Conferma" }).click();
  await row.getByText("Sospeso").waitFor();
  assert.equal(state(), `suspended ${code} 7`);
  assert.ok(Number(sql(`select count(*) from audit_log where target_id = (select id::text from studios where name = '${name}')`)) >= 3);
});

test("codici: genera, esporta e revoca", async () => {
  const note = `Prova ${rand()}`;
  await section("Codici regalo");
  await page.getByLabel("Quanti").fill("2");
  await page.getByLabel("Nota interna").fill(note);
  await page.getByRole("button", { name: "Genera codici" }).click();
  await page.getByText("2 codici creati.").waitFor();
  await page.getByLabel("Cerca codice o nota").fill(note);
  await page.getByLabel("Cerca codice o nota").press("Enter");
  await page.waitForURL(/q=Prova/);
  const rows = page.getByRole("row", { name: new RegExp(note) });
  await rows.first().waitFor();
  assert.equal(await rows.count(), 2);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Esporta CSV" }).click()]);
  assert.equal((await readFile(await download.path(), "utf8")).trim().split("\r\n").length, 3);
  await rows.first().getByRole("button", { name: "Revoca" }).click();
  await rows.first().getByRole("button", { name: "Conferma la revoca" }).click();
  await page.getByText("Revocato", { exact: true }).waitFor();
  await shot("codici");
  assert.equal(sql(`select count(*) from gift_codes where note = '${note}' and revoked_at is not null`), "1");
});

test("inviti: ripubblica i contenuti pubblicati, non la bozza; pareri con consenso", async () => {
  const couple = await newPage(browser);
  const { id, slug } = await publishInvite(couple.page, "Madreperla", /^(1|Un)/);
  const file = async () => {
    const { version } = JSON.parse(await readFile(path.join(STORE, `s/${slug}.json`), "utf8"));
    return { version, html: await readFile(path.join(STORE, `i/${id}/${version}/index.html`), "utf8").catch(() => "") };
  };
  const notice = await readFile(path.join(STORE, `n/${id}.json`), "utf8");
  const first = await file();
  sql(`update invitations set content = jsonb_set(content, '{couple,partner1}', '"BozzaSegreta"') where id = '${id}'`);
  sql(`insert into reviews (invitation_id, user_id, kind, body, consent_publish, consent_at) select id, owner_id, 'text', 'Bellissimo ${slug}', true, now() from invitations where id = '${id}'`);

  await section("Inviti pubblicati");
  const row = page.getByRole("row", { name: new RegExp(slug) });
  await row.getByRole("button", { name: "Ripubblica" }).click();
  await row.getByRole("button", { name: "Conferma" }).click();
  await row.getByText("Ripubblicato.").waitFor();
  await shot("inviti");
  const second = await file();
  assert.notEqual(second.version, first.version);
  assert.ok(!second.html.includes("BozzaSegreta"), "la bozza non va online");
  assert.equal(await readFile(path.join(STORE, `n/${id}.json`), "utf8"), notice, "gli avvisi restano agli sposi");
  assert.equal(sql(`select count(*) from audit_log where action = 'invitation.republish' and target_id = '${id}'`), "1");

  await section("Pareri");
  const card = page.locator("article", { hasText: slug });
  await card.getByRole("button", { name: "Approva" }).click();
  await card.waitFor({ state: "detached" });
  assert.equal(sql(`select status from reviews where invitation_id = '${id}'`), "approved");

  await section("Funnel dell'editor");
  await page.getByText("Bozza creata").waitFor();
  await shot("funnel");
  assert.notEqual(sql(`select count(*) from funnel_events where invitation_id = '${id}' and event = 'publish.open'`), "0");
  await couple.context.close();
});

test("catalogo: brano caricato e pubblicato", async () => {
  const title = `Prova ${rand()}`;
  await section("Template e musica");
  await page.getByLabel("File MP3").setInputFiles("supabase/storage/music/promessa.mp3");
  await page.getByLabel("Titolo").fill(title);
  await page.getByLabel("Ho verificato i diritti").check();
  await page.getByRole("button", { name: "Carica brano" }).click();
  await page.getByText("Brano caricato").waitFor();
  await page.getByRole("switch", { name: `Pubblica ${title}` }).click();
  await page.locator(`[role=switch][aria-label="Pubblica ${title}"][aria-checked=true]`).waitFor();
  assert.equal(sql(`select is_published and rights_verified and duration_seconds between 20 and 30 from music_tracks where title = '${title}'`), "t");
  await shot("catalogo");
  sql(`delete from music_tracks where title = '${title}'`);
  assert.deepEqual(problems, []);
});

test("backoffice: nessuna pagina sborda, dal telefono al computer", async () => {
  const wide = [];
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of ["", "lista", "codici", "referral", "inviti", "pareri", "catalogo", "funnel", "planner"]) {
      await page.goto(`${BASE}/admin/${name}`);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) wide.push(`/admin/${name} a ${width}px: ${over}px di troppo`);
      if (process.env.SHOT && (width === 390 || width === 1024)) await shot(`${name || "home"}-${width}`);
    }
  }
  assert.deepEqual(wide, []);
});
