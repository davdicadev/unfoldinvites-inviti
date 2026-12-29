// PIN dell'invito, QR e versione offline (ZIP aperto da file://, senza internet).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { BASE, chromium, newPage } from "./helpers.mjs";
import { publishInvite, serveInvites, STORE } from "./inviti.mjs";

let browser, invites;
before(async () => {
  invites = await serveInvites(54396);
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  invites?.close();
});

test("PIN: si accende, l'ospite lo scrive una volta, e cambiandolo l'invito si richiude", async () => {
  const { page, problems, context } = await newPage(browser);
  const { id, slug } = await publishInvite(page, "Santorini", /^(1|Un)/);
  await page.getByRole("link", { name: "PIN" }).click();
  await page.getByRole("switch", { name: "PIN per aprire l'invito" }).click();
  await page.getByText("PIN acceso. Mandatelo insieme al link.").waitFor();
  const shown = () => page.locator("p", { hasText: /^\d{4}$/ }).innerText();
  const pin = await shown();
  assert.ok(!(await readFile(path.join(STORE, `k/${id}.json`), "utf8")).includes(`"${pin}"`));

  const guest = await browser.newContext({ locale: "it-IT" });
  const p = await guest.newPage();
  await p.goto(`${invites.origin}/${slug}`);
  await p.getByLabel("PIN").fill(pin === "0000" ? "1111" : "0000");
  await p.getByRole("button", { name: "Apri l'invito" }).click();
  await p.getByText("Il PIN non è giusto. Riprovate.").waitFor();
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/pin.png` });
  await p.getByLabel("PIN").fill(pin);
  await p.getByRole("button", { name: "Apri l'invito" }).click();
  await p.locator("#invito").waitFor({ state: "attached" });
  await p.goto(`${invites.origin}/${slug}`);
  assert.match(await p.title(), /Nora/);

  // Il PIN è nel messaggio da condividere
  await page.goto(`${BASE}/app/inviti/${id}/pubblicato`);
  await page.getByRole("link", { name: `PIN ${pin}` }).waitFor();
  assert.match(decodeURIComponent(await page.getByRole("link", { name: "WhatsApp" }).getAttribute("href")), new RegExp(`PIN per aprirlo è ${pin}`));
  await page.getByRole("button", { name: "QR" }).click();
  await page.getByRole("dialog").getByRole("img", { name: "QR dell'invito" }).waitFor();
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/qr.png` });
  const [png] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Scarica in PNG" }).click()]);
  assert.equal(png.suggestedFilename(), `qr-${slug}.png`);

  await page.goto(`${BASE}/app/inviti/${id}/privacy`);
  await page.getByRole("button", { name: "Cambia PIN" }).click();
  await page.getByText(/PIN cambiato/).waitFor();
  await p.reload();
  await p.getByRole("heading", { name: "Un invito privato" }).waitFor();
  await page.getByRole("switch", { name: "PIN per aprire l'invito" }).click();
  await page.getByText(/PIN spento/).waitFor();
  await p.reload();
  assert.match(await p.title(), /Nora/);
  assert.deepEqual(problems, []);
  await guest.close();
  await context.close();
});

for (const envelope of ["Madreperla", "Santorini", "Zagara"]) {
  test(`${envelope}: lo ZIP si apre dal computer, senza internet e senza errori`, async () => {
    const { page, problems, context } = await newPage(browser);
    const { id, slug } = await publishInvite(page, envelope, /^(1|Un)/);
    await page.goto(`${BASE}/app/inviti/${id}/scarica`);
    const [zip] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Scarica lo ZIP" }).click()]);
    assert.equal(zip.suggestedFilename(), `${slug}.zip`);
    const dir = await mkdtemp(path.join(tmpdir(), "unfold-zip-"));
    execFileSync("unzip", ["-q", await zip.path(), "-d", dir]);
    assert.deepEqual(problems, []);
    await context.close();

    const offline = await browser.newContext({ offline: true, viewport: { width: 390, height: 844 } });
    const p = await offline.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("requestfailed", (r) => errors.push(`${r.failure()?.errorText} ${r.url()}`));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await p.goto(pathToFileURL(path.join(dir, "index.html")).href);
    await p.locator("html.is-ready").waitFor({ state: "attached" });
    await p.waitForTimeout(800);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/zip-${envelope}.png` });
    assert.match(await p.title(), /Nora/);
    assert.equal(await p.locator(".rsvp, .watermark").count(), 0);
    assert.deepEqual(errors, []);
    await offline.close();
  });
}
