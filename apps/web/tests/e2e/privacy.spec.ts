import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./helpers";

const WORKER = "http://localhost:8787";
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const DB = process.env.E2E_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const sql = (q: string) => execSync(`psql "${DB}" -Atc "${q.replace(/"/g, '\\"')}"`, { encoding: "utf8" }).trim();
const cronSecret = () =>
  process.env.CRON_SECRET ?? readFileSync(path.join(__dirname, "../../.env.local"), "utf8").match(/^CRON_SECRET=(.+)$/m)![1];

test.describe("cookie", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("il banner chiede la scelta, rifiutare la ricorda, si riapre dal piè di pagina", async ({ page, context }) => {
    await page.goto("/");
    const banner = page.getByTestId("cookie-banner");
    await expect(banner).toBeVisible();
    await expect(banner.getByRole("link", { name: "Cookie policy" })).toBeVisible();
    await banner.getByRole("button", { name: "Rifiuta", exact: true }).click();
    await expect(banner).toHaveCount(0);
    const consent = (await context.cookies()).find((c) => c.name === "unfold_consent")!;
    expect(JSON.parse(decodeURIComponent(consent.value))).toMatchObject({ v: 1, stats: false, marketing: false });
    await page.reload();
    await expect(page.getByTestId("cookie-banner")).toHaveCount(0);

    // Si cambia idea dal piè di pagina.
    await page.getByRole("button", { name: "Impostazioni cookie" }).click();
    await expect(banner.getByRole("checkbox", { name: /Statistiche/ })).not.toBeChecked();
    await banner.getByRole("checkbox", { name: /Statistiche/ }).check();
    await banner.getByRole("button", { name: "Salva le scelte" }).click();
    const after = (await context.cookies()).find((c) => c.name === "unfold_consent")!;
    expect(JSON.parse(decodeURIComponent(after.value))).toMatchObject({ stats: true, marketing: false });
  });

  test("chiudere con la X vale come rifiuto", async ({ page, context }) => {
    await page.goto("/catalogo");
    await page.getByRole("button", { name: "Chiudi e rifiuta i cookie facoltativi" }).click();
    const c = (await context.cookies()).find((x) => x.name === "unfold_consent")!;
    expect(JSON.parse(decodeURIComponent(c.value))).toMatchObject({ stats: false, marketing: false });
  });
});

test("privacy e cookie policy, con i campi del titolare da completare", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy policy");
  await expect(page.locator(".legal-todo").first()).toHaveText("[RAGIONE SOCIALE O NOME]");
  await expect(page.getByText("cancellate dopo 12 mesi senza modifiche")).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "Cookie policy" }).click();
  await expect(page).toHaveURL(/\/cookie$/);
  await expect(page.getByRole("cell", { name: "unfold_consent" })).toBeVisible();
});

test("pulizia notturna: avviso a 11 mesi, cancellazione dopo 30 giorni, mai senza avviso", async ({ request }) => {
  expect((await request.get("/api/cron/pulizia")).status()).toBe(401);
  // Una bozza di prova di Anna, ferma da 11 mesi (le altre bozze del seed servono ad altri test).
  const draft = "cccccccc-0000-4000-8000-00000000000c";
  sql(`insert into public.invitations (id, owner_id, product, tier, template_id, content, languages) values ('${draft}', '44444444-4444-4444-8444-444444444444', 'invitation', 'complete', 'madreperla', '{}', '{it}') on conflict do nothing`);
  sql(`set session_replication_role = replica; update public.invitations set updated_at = now() - interval '11 months 1 day' where id = '${draft}'`);
  const auth = { Authorization: `Bearer ${cronSecret()}` };

  const first = await (await request.get("/api/cron/pulizia", { headers: auth })).json();
  expect(first.warned).toBeGreaterThanOrEqual(1);
  const list = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent('to:"anna.luca@esempio.test" subject:"cancellata"')}`)).json();
  expect(list.messages.length).toBeGreaterThanOrEqual(1);
  expect(sql(`select count(*) from public.invitations where id = '${draft}'`)).toBe("1");

  // 30 giorni dopo, ancora ferma: si cancella.
  sql(`set session_replication_role = replica; update public.draft_deletion_notices set warned_at = now() - interval '31 days', delete_after = now() - interval '1 day' where invitation_id = '${draft}'; update public.invitations set updated_at = now() - interval '12 months' where id = '${draft}'`);
  const second = await (await request.get("/api/cron/pulizia", { headers: auth })).json();
  expect(second.deleted).toBe(1);
  expect(sql(`select count(*) from public.invitations where id = '${draft}'`)).toBe("0");
});

test("la coppia scarica i suoi dati ed elimina l'account: l'invito va offline", async ({ page, request }) => {
  const email = uniqueEmail("addio");
  await signIn(page, email, "/accedi?next=/area/nuovo?template=madreperla");
  await page.getByLabel("Primo nome").fill("Laura");
  await page.getByLabel("Secondo nome").fill("Pietro");
  await page.getByLabel("Il grande giorno").fill("2027-10-02");
  await page.getByRole("button", { name: "Create la bozza" }).click();
  await expect(page).toHaveURL(/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)![1];
  const slug = `laura-pietro-${Date.now().toString(36)}`;
  await page.goto(`/area/inviti/${id}/modifica/link`);
  await page.getByLabel("Indirizzo dell'invito").fill(slug);
  await page.getByRole("button", { name: "Salva il link" }).click();
  await expect(page.locator("#slug-state")).toHaveText("Link salvato.");
  await page.goto(`/area/inviti/${id}/pubblica`);
  await page.getByLabel("Codice regalo").fill("UNF-TEST-0010");
  await page.getByRole("button", { name: "Pubblicate ora" }).click();
  await page.getByRole("button", { name: "Pubblica comunque" }).click();
  await expect(page).toHaveURL(/pubblicato$/);
  expect((await request.get(`${WORKER}/${slug}`)).status()).toBe(200);

  await page.goto("/area");
  await page.getByRole("link", { name: "Il vostro account" }).click();
  const data = await (await page.request.get("/area/account/export")).json();
  expect(data.account.email).toBe(email);
  expect(data.invitations[0].content.couple.partner1).toBe("Laura");
  expect(data.guestResponses[id]).toEqual([]);

  await page.getByRole("button", { name: "Elimina l'account…" }).click();
  await page.getByLabel("Scrivete ELIMINA").fill("elimina sbagliato");
  await page.getByRole("button", { name: "Elimina per sempre" }).click();
  await expect(page.locator(".error")).toContainText("Scrivete ELIMINA");
  await page.getByLabel("Scrivete ELIMINA").fill("ELIMINA");
  await page.getByRole("button", { name: "Elimina per sempre" }).click();
  await expect(page.getByTestId("account-deleted")).toBeVisible();

  expect((await request.get(`${WORKER}/${slug}`)).status()).not.toBe(200);
  expect(sql(`select count(*) from auth.users where email = '${email}'`)).toBe("0");
  expect(sql(`select count(*) from public.invitations where id = '${id}'`)).toBe("0");
  expect(sql(`select count(*) from public.audit_log where action = 'account.deleted'`)).not.toBe("0");
});
