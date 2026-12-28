// Strumenti comuni ai test end-to-end.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

export const { chromium } = createRequire(import.meta.url)("playwright");
export const BASE = process.env.E2E_BASE ?? "http://localhost:3000";
export const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

/** Aspetta l'email con il codice per `to` e restituisce le 6 cifre. */
export async function readCode(to, { after: since = 0 } = {}) {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const { messages = [] } = await res.json();
    const fresh = messages.find((m) => Date.parse(m.Created) > since);
    if (fresh) {
      const match = fresh.Subject.match(/(\d{6})/);
      assert.ok(match, `codice nell'oggetto: ${fresh.Subject}`);
      return match[1];
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`nessuna email per ${to}`);
}

/** Pagina a 390×844 che raccoglie errori CSP ed eccezioni. */
export async function newPage(browser, options = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "it-IT", ...options });
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => {
    if (m.type() === "error" && /Content Security Policy|Refused/i.test(m.text())) problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(e.message));
  return { page, problems, context };
}

/** Accesso con OTP a partire da una pagina protetta: torna su `next` a fine accesso. */
export async function signIn(page, email, next = "/app") {
  await page.goto(`${BASE}${next}`);
  const sentAt = Date.now() - 1000;
  await page.getByLabel("La vostra email").fill(email);
  await page.getByRole("button", { name: "Ricevi il codice" }).click();
  await page.getByRole("heading", { name: "Controllate la posta" }).waitFor();
  await page.getByLabel("Cifra 1 di 6").fill(await readCode(email, { after: sentAt }));
  await page.waitForURL(`${BASE}${next}`);
}

/** SQL sul database locale (solo per preparare i casi di test, es. un invito acquistato). */
export function sql(query) {
  const { execFileSync } = createRequire(import.meta.url)("node:child_process");
  const container = process.env.E2E_DB_CONTAINER ?? "supabase_db_unfold";
  return execFileSync("docker", ["exec", container, "psql", "-U", "postgres", "-tAc", query], { encoding: "utf8" }).trim();
}
