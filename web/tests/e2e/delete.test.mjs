// Cancellazione di un invito e dell'account, fatta dagli sposi: spariscono file, foto, risposte e righe.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { BASE, chromium, newPage, signIn, sql } from "./helpers.mjs";
import { publishInvite, rand, serveInvites, STORE } from "./inviti.mjs";

let browser, invites;
before(async () => {
  invites = await serveInvites(54392);
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  invites?.close();
});

test("si cancella un invito online, poi l'account con quello che resta", async () => {
  const { page, problems, context } = await newPage(browser);
  const { id, slug } = await publishInvite(page, "Santorini", /^(1|Un)/);
  const other = `${slug}-prima`;
  // Un indirizzo avuto in passato e una risposta di un ospite
  sql(`insert into private.published_slugs (slug, invitation_id) values ('${other}', '${id}')`);
  sql(`insert into guests (invitation_id, household_name, people_count, invited_days) values ('${id}', 'Zia Pina', 2, '{0}')`);
  await invites.db.prepare("INSERT INTO invite_opens (invitation_id, guest_id, count, last_at, delete_after) VALUES (?, '', 1, '2026-12-29', '2027-12-31')").bind(id).run();
  assert.equal((await fetch(`${invites.origin}/${slug}`)).status, 200);
  assert.ok(existsSync(path.join(STORE, `x/${id}.json`)) && existsSync(path.join(STORE, `e/${id}.json`)), "pulizia e promemoria programmati");

  await page.goto(`${BASE}/app/inviti`);
  await page.getByRole("link", { name: "Elimina: Nora & Elia" }).click();
  await page.getByRole("heading", { name: "Elimina l'invito" }).waitFor();
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/elimina.png`, fullPage: true });
  const button = page.getByRole("button", { name: "Elimina l'invito" });
  assert.ok(await button.isDisabled());
  await page.getByRole("checkbox").check();
  await button.click();
  await page.getByText("Invito eliminato.").waitFor();
  assert.equal((await fetch(`${invites.origin}/${slug}`)).status, 503, "l'indirizzo non è più un invito");
  for (const k of [`s/${slug}.json`, `x/${id}.json`, `e/${id}.json`, `r/${id}.json`, `n/${id}.json`]) assert.ok(!existsSync(path.join(STORE, k)), k);
  assert.equal(sql(`select (select count(*) from invitations where id = '${id}' or parent_invitation_id = '${id}') + (select count(*) from guests where invitation_id = '${id}')`), "0");
  assert.equal((await invites.db.prepare("SELECT count(*) AS n FROM invite_opens WHERE invitation_id = ?").bind(id).first()).n, 0);
  assert.equal(sql(`select count(*) from private.published_slugs where slug = '${slug}'`), "1", "l'indirizzo resta occupato");

  // Una bozza e poi tutto l'account
  await page.goto(`${BASE}/app/inizia`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByLabel("Primo nome").fill("Nora");
  await page.getByLabel("Secondo nome").fill("Elia");
  await page.getByLabel("Il giorno del sì").fill("2027-10-02");
  await page.getByLabel("Dove").fill("Spoleto");
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const draft = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  const owner = sql(`select owner_id from invitations where id = '${draft}'`);
  await page.goto(`${BASE}/app/aiuto`);
  await page.getByRole("link", { name: "Elimina l'account" }).click();
  await page.getByRole("checkbox").check();
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/elimina-account.png`, fullPage: true });
  await page.getByRole("button", { name: "Elimina l'account" }).click();
  await page.getByText("Account e inviti eliminati.").waitFor();
  assert.equal(sql(`select (select count(*) from auth.users where id = '${owner}') + (select count(*) from invitations where id = '${draft}')`), "0");
  await page.goto(`${BASE}/app`);
  await page.getByLabel("La vostra email").waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});

test("chi gestisce uno studio passa dall'assistenza; gli inviti altrui non si cancellano", async () => {
  const { page, context } = await newPage(browser);
  const email = `studio-${rand()}@unfold.test`;
  await signIn(page, email, "/app/aiuto/account");
  sql(`with s as (insert into studios (name, contact_email) values ('Studio di prova', '${email}') returning id) insert into studio_members (studio_id, user_id, role) select s.id, u.id, 'owner' from s, auth.users u where u.email = '${email}' on conflict do nothing`);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Elimina l'account" }).click();
  await page.getByText(/Il vostro account gestisce uno studio/).waitFor();
  const other = sql("select id from invitations where studio_id is null and owner_id is not null limit 1");
  assert.equal((await page.goto(`${BASE}/app/inviti/${other}/elimina`)).status(), 404);
  await context.close();
});
