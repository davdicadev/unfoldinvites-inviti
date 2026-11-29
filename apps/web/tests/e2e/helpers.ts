import { createHmac } from "node:crypto";
import { expect, type Page } from "@playwright/test";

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
  await page.goto(start);
  const sentAt = new Date(Date.now() - 2000);
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Ricevete il codice" }).click();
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
