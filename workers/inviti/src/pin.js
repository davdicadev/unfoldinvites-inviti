// PIN dell'invito (facoltativo): chi apre il link generale scrive 4 cifre, una volta per telefono.
// k/<invito>.json su R2 lo scrive l'app (web/src/lib/invitations/pin.ts): { pin: sha256(key:PIN), key }.
// "key" è casuale e cambia con il PIN: il cookie di chi è entrato ne è l'impronta, quindi non si
// può indovinare provando i 10.000 PIN, e un PIN nuovo richiude l'invito a tutti.
// I link personali della lista invitati aprono senza PIN.

import { sha256 } from "./guests.js";

export const PIN_TRIES = 10; // PIN sbagliati all'ora per indirizzo e invito
export const PIN_TRIES_ALL = 100; // e per invito in tutto: chi prova da tanti indirizzi ci metterebbe giorni

const cookieName = (invitation) => `unfold_pin_${invitation.slice(0, 8)}`;

export async function pinOpen(request, invitation, lock) {
  const wanted = `${cookieName(invitation)}=${await sha256(`aperto:${lock.key}`)}`;
  return (request.headers.get("Cookie") ?? "").split(/;\s*/).includes(wanted);
}

export async function pinCookie(invitation, lock) {
  return `${cookieName(invitation)}=${await sha256(`aperto:${lock.key}`)}; Path=/; Max-Age=15552000; HttpOnly; Secure; SameSite=Lax`;
}

/**
 * "ok", "wrong" o "limit". Il tentativo si conta prima di controllare il PIN, così mandarne tanti
 * insieme non aggira il limite; se il PIN è giusto si restituisce.
 */
export async function checkPin(env, request, invitation, lock, pin) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  const addr = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
  const hour = Math.floor(Date.now() / 3_600_000);
  const take = async (who, max) => {
    const key = await sha256(`${env.RATE_SECRET ?? ""}:pin:${hour}:${invitation}:${who}`);
    const row = await env.RSVP.prepare("INSERT INTO rsvp_rate (key, count, hour) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count").bind(key, hour).first();
    return { over: row.count > max, back: () => env.RSVP.prepare("UPDATE rsvp_rate SET count = count - 1 WHERE key = ?").bind(key).run() };
  };
  const mine = await take(addr, PIN_TRIES);
  if (mine.over) return "limit";
  const all = await take("tutti", PIN_TRIES_ALL);
  if (all.over) return "limit";
  if (/^\d{4}$/.test(pin) && (await sha256(`${lock.key}:${pin}`)) === lock.pin) {
    await Promise.all([mine.back(), all.back()]);
    return "ok";
  }
  return "wrong";
}

const TEXT = {
  it: { title: "Un invito privato", text: "Scrivete il PIN di 4 cifre che avete ricevuto dagli sposi.", label: "PIN", open: "Apri l'invito", wrong: "Il PIN non è giusto. Riprovate.", limit: "Troppi tentativi. Riprovate tra un'ora, o chiedete agli sposi il vostro link personale." },
  en: { title: "A private invitation", text: "Enter the 4-digit PIN you received from the couple.", label: "PIN", open: "Open the invitation", wrong: "That PIN isn't right. Please try again.", limit: "Too many attempts. Try again in an hour, or ask the couple for your personal link." },
};

export function pinPage(lang, problem = null) {
  const l = lang === "it" ? "it" : "en";
  const t = TEXT[l];
  const err = problem ? `<p class="err" id="err" role="alert">${t[problem]}</p>` : "";
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${t.title}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAF7F2;color:#2A2622;font:16px/1.6 Montserrat,system-ui,sans-serif;text-align:center}main{padding:24px;max-width:340px}svg{color:#4F6B5A}h1{font:400 30px/1.2 "Playfair Display",Georgia,serif;color:#2F4237;margin:12px 0 8px}p{margin:0 0 20px;color:#4A443E}label{display:block;font-size:13px;font-weight:600;margin-bottom:6px}input{box-sizing:border-box;width:100%;min-height:54px;border:1px solid #D8D0C5;border-radius:999px;background:#fff;color:#2A2622;font:600 24px/1 Montserrat,system-ui,sans-serif;letter-spacing:.4em;text-indent:.4em;text-align:center}button{width:100%;min-height:54px;margin-top:12px;border:0;border-radius:999px;background:#4F6B5A;color:#fff;font:600 16px Montserrat,system-ui,sans-serif;cursor:pointer}button:hover{background:#3E5547}.err{margin:12px 0 0;color:#A3402F;font-size:14px}</style></head><body><main><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18v13H3zM3 6l9 7 9-7"/></svg><h1>${t.title}</h1><p>${t.text}</p><form method="post"><label for="pin">${t.label}</label><input id="pin" name="pin" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required autofocus${problem ? ' aria-invalid="true" aria-describedby="err"' : ""}><button>${t.open}</button>${err}</form></main></body></html>`;
}
