import path from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { expect, type Page } from "@playwright/test";

const CONSENT_COOKIES = (JSON.parse(readFileSync(path.join(__dirname, "consent.json"), "utf8")) as { cookies: Parameters<import("@playwright/test").BrowserContext["addCookies"]>[0] }).cookies;

const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

type MailSummary = { ID: string; To: { Address: string }[]; Subject: string; Created: string };

/** Aspetta l'email più recente per questo indirizzo e ne estrae il codice di 6 cifre. */
export async function readOtp(email: string, after: Date): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const data = (await res.json()) as { messages: MailSummary[] };
    const mail = data.messages.find((m) => new Date(m.Created) >= after);
    if (mail) {
      const match = mail.Subject.match(/\b(\d{6})\b/);
      if (match) return match[1];
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Nessun codice ricevuto per ${email}`);
}

export function uniqueEmail(prefix: string): string {
  return `${prefix}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@esempio.test`;
}

/** Login completo con email e codice. */
export async function signIn(page: Page, email: string, start = "/accedi") {
  // Contesti creati a mano nei test: scelte sui cookie già fatte, come in playwright.config.
  await page.context().addCookies(CONSENT_COOKIES);
  await page.goto(start);
  const sentAt = new Date(Date.now() - 2000);
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Ricevete il codice" }).click();
  // Un codice al minuto per indirizzo: se lo stesso utente è appena entrato in un altro test, si aspetta.
  if (!(await page.waitForURL(/\/accedi\/codice/, { timeout: 5000 }).then(() => true, () => false))) {
    await page.waitForTimeout(61_000);
    sentAt.setTime(Date.now() - 2000);
    await page.getByRole("button", { name: "Ricevete il codice" }).click();
  }
  await expect(page).toHaveURL(/\/accedi\/codice/);
  const code = await readOtp(email, sentAt);
  await page.getByRole("textbox", { name: "Codice di 6 cifre" }).fill(code);
  await page.getByRole("button", { name: "Entrate" }).click();
  // Login completato solo quando si lascia /accedi (i cookie di sessione sono impostati).
  await page.waitForURL((url) => !url.pathname.includes("/accedi"));
}

/** Codice TOTP (RFC 6238) da una chiave base32, come l'app di autenticazione. */
export function totp(secretBase32: string, at = Date.now()): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const ch of secretBase32.replace(/=+$/, "").toUpperCase()) {
    bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
  }
  const bytes = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 1000 / 30)));
  const hmac = createHmac("sha1", bytes).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const value = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return value.toString().padStart(6, "0");
}

/**
 * Login dello staff con la verifica in due passaggi.
 * La prima volta (database appena ripristinato) configura l'app di autenticazione e
 * salva la chiave in un file, così i test successivi la riusano.
 */
export async function staffSignIn(page: Page, email: string) {
  const file = path.join(process.cwd(), "test-results", `.totp-${email}`);
  await signIn(page, email, "/accedi?next=/admin");
  await expect(page).toHaveURL(/\/admin\/verifica$/);
  const qr = page.getByTestId("totp-secret");
  let secret: string;
  if (await qr.isVisible()) {
    secret = (await qr.textContent())!.trim();
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, secret);
  } else {
    secret = readFileSync(file, "utf8").trim();
  }
  // Un codice già usato non vale due volte: se serve, si aspetta il successivo.
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.getByRole("textbox", { name: "Codice dell'app" }).fill(totp(secret));
    await page.getByRole("button", { name: "Verifica" }).click();
    try {
      await page.waitForURL(/\/admin$/, { timeout: 5000 });
      return;
    } catch {
      await page.waitForTimeout(31_000 - (Date.now() % 30_000));
    }
  }
  throw new Error(`Verifica non riuscita per ${email}`);
}
