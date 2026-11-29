// PIN facoltativo dell'invito.
// Il PIN in chiaro resta nella piattaforma (la coppia lo vede e lo manda agli ospiti);
// qui arriva solo l'hash PBKDF2 con il suo sale. Dopo il PIN giusto, un cookie firmato
// apre l'invito: cambiando PIN, i vecchi cookie smettono di valere.

import type { SiteMeta } from "./index";

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function hashPin(pin: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const salt = new Uint8Array(saltHex.match(/../g)!.map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100_000 }, key, 256);
  return hex(bits);
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyPin(pin: string, stored: { hash: string; salt: string }): Promise<boolean> {
  if (!/^\d{4,6}$/.test(pin)) return false;
  return safeEqual(await hashPin(pin, stored.salt), stored.hash);
}

export function pinCookieName(id: string): string {
  return `unfold_pin_${id.replace(/-/g, "").slice(0, 16)}`;
}

/** HMAC(id + hash del PIN): valido finché il PIN non cambia. */
export async function pinCookieValue(secret: string, meta: SiteMeta): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(`${meta.id}:${meta.pin?.hash ?? ""}`)));
}

const TEXTS: Record<string, { title: string; label: string; submit: string; wrong: string }> = {
  it: { title: "Invito riservato", label: "Inserite il PIN che vi hanno dato gli sposi", submit: "Apri l'invito", wrong: "Il PIN non è corretto. Riprovate." },
  en: { title: "Private invitation", label: "Enter the PIN the couple gave you", submit: "Open the invitation", wrong: "The PIN is not correct. Please try again." },
};

/** Pagina del PIN: autonoma, senza script, stile sobrio. */
export function pinPage(lang: string, wrong: boolean, slug: string): string {
  const t = TEXTS[lang] ?? TEXTS.it;
  return `<!doctype html><html lang="${lang in TEXTS ? lang : "it"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${t.title}</title>
<style>
body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#F7F3ED;color:#3A3632;font:17px/1.5 Georgia,serif}
form{width:min(100% - 32px,360px);text-align:center;display:grid;gap:14px}
h1{margin:0;font-weight:400;font-size:30px;color:#3E4E6B}
label{font-size:15px}
input{font:500 28px/1 Georgia,serif;letter-spacing:.4em;text-align:center;padding:12px 0 12px .4em;border:1px solid #CDBDA6;border-radius:10px;background:#FFFDF9;color:#3A3632}
button{min-height:48px;border:0;border-radius:999px;background:#3E4E6B;color:#fff;font:500 15px system-ui,sans-serif;cursor:pointer}
p[role=alert]{margin:0;color:#8A3B32;font-size:15px}
</style></head><body>
<form method="post" action="/${slug}/pin">
<h1>${t.title}</h1>
<label for="pin">${t.label}</label>
<input id="pin" name="pin" inputmode="numeric" autocomplete="off" pattern="[0-9]{4,6}" maxlength="6" required autofocus>
${wrong ? `<p role="alert">${t.wrong}</p>` : ""}
<button type="submit">${t.submit}</button>
</form></body></html>`;
}
