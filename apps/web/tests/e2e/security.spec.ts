import { unzipSync } from "fflate";
import { expect, test, type Page } from "@playwright/test";
import { signIn, staffSignIn, uniqueEmail } from "./helpers";

const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";

/** Il token di accesso della sessione (cookie sb-…-auth-token, "base64-" + JSON). */
async function accessToken(page: Page): Promise<string> {
  const parts = (await page.context().cookies()).filter((c) => /^sb-.*-auth-token(\.\d+)?$/.test(c.name)).sort((a, b) => a.name.localeCompare(b.name));
  const raw = parts.map((c) => c.value).join("");
  return JSON.parse(Buffer.from(raw.replace(/^base64-/, ""), "base64url").toString("utf8")).access_token;
}

async function publishableKey(): Promise<string> {
  // La chiave pubblica è nella pagina (variabile NEXT_PUBLIC): la prendiamo dall'ambiente dei test.
  return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? (await import("node:fs")).readFileSync(`${__dirname}/../../.env.local`, "utf8").match(/^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=(.+)$/m)![1];
}

test("un brano scritto a mano nei contenuti non fa scaricare indirizzi esterni al server", async ({ page }) => {
  await signIn(page, uniqueEmail("ssrf"), "/accedi?next=/area/nuovo?template=madreperla");
  await page.getByLabel("Primo nome").fill("Eva");
  await page.getByLabel("Secondo nome").fill("Adamo");
  await page.getByLabel("Il grande giorno").fill("2027-08-08");
  await page.getByRole("button", { name: "Create la bozza" }).click();
  await expect(page).toHaveURL(/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)![1];

  // Scrittura diretta nel database (senza passare dal wizard), come farebbe un attaccante.
  const headers = { apikey: await publishableKey(), Authorization: `Bearer ${await accessToken(page)}`, "Content-Type": "application/json", Prefer: "return=representation" };
  const current = await (await page.request.get(`${SUPABASE}/rest/v1/invitations?id=eq.${id}&select=content`, { headers })).json();
  const content = { ...current[0].content, music: { trackId: "x", src: "http://127.0.0.1:54321/rest/v1/?x=/a.mp3", title: "x" } };
  const patch = await page.request.patch(`${SUPABASE}/rest/v1/invitations?id=eq.${id}`, { headers, data: { content } });
  expect(patch.ok()).toBe(true);

  const zip = unzipSync(new Uint8Array(await (await page.request.get(`/area/inviti/${id}/offline`)).body()));
  expect(Object.keys(zip).filter((k) => k.startsWith("music/"))).toEqual([]);
  expect(new TextDecoder().decode(zip["index.html"])).not.toContain("54321");
});

test("lo staff non apre le risposte degli ospiti né la versione offline di una coppia", async ({ page }) => {
  test.setTimeout(180_000);
  await staffSignIn(page, "collaboratrice@unfold.test");
  const giulia = "aaaaaaaa-0000-4000-8000-000000000001";
  expect((await page.goto(`/area/inviti/${giulia}/risposte`))?.status()).toBe(404);
  expect((await page.request.get(`/area/inviti/${giulia}/risposte/export`)).status()).toBe(404);
  expect((await page.request.get(`/area/inviti/${giulia}/offline`)).status()).toBe(404);
  // Dal backoffice invece l'invito si vede, come previsto.
  expect((await page.goto(`/admin/inviti/${giulia}`))?.status()).toBe(200);
});
