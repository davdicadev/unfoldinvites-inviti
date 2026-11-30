import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import { unzipSync } from "fflate";
import { signIn, uniqueEmail } from "./helpers";

test("la versione offline si apre da file, senza internet", async ({ page, context }) => {
  // Una coppia nuova con una bozza in due lingue: la versione offline c'è anche prima di pubblicare.
  await signIn(page, uniqueEmail("offline"), "/accedi?next=/area/nuovo?template=madreperla");
  await page.getByLabel("Primo nome").fill("Giulia");
  await page.getByLabel("Secondo nome").fill("Marco");
  await page.getByLabel("Il grande giorno").fill("2027-06-12");
  await page.getByLabel("English").check();
  await page.getByRole("button", { name: "Create la bozza" }).click();
  await expect(page).toHaveURL(/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)![1];
  const res = await page.request.get(`/area/inviti/${id}/offline`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-disposition"]).toContain('filename="invito-giulia-marco.zip"');
  // Un'altra persona non scarica l'invito altrui.
  expect((await page.context().request.get("/area/inviti/aaaaaaaa-0000-4000-8000-000000000001/offline")).status()).toBe(404);

  const files = unzipSync(new Uint8Array(await res.body()));
  const names = Object.keys(files);
  expect(names).toEqual(expect.arrayContaining(["index.html", "index.en.html", "LEGGIMI.txt"]));
  expect(names.some((n) => /^t\/madreperla\/v2-[0-9a-f]{10}\/offline\/bundle\.js$/.test(n))).toBe(true);
  // Il brano di prova è un file del template: sta in t/…/assets/audio.
  expect(names.some((n) => n.endsWith("/assets/audio/placeholder-piano.mp3"))).toBe(true);

  const dir = mkdtempSync(path.join(tmpdir(), "unfold-offline-"));
  for (const [name, data] of Object.entries(files)) {
    const full = path.join(dir, name);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, data);
  }

  // Nessuna richiesta di rete: tutto deve venire dai file dell'archivio.
  await context.route(/^https?:\/\//, (route) => route.abort());
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(pathToFileURL(path.join(dir, "index.html")).href);
  await expect(page.locator("html")).toHaveClass(/is-ready/);
  await expect(page.getByRole("button", { name: /Apri l'invito/ })).toBeVisible();
  await expect(page.locator(".unfold-lang a", { hasText: "EN" })).toHaveAttribute("href", "index.en.html");
  expect(errors).toEqual([]);
});
