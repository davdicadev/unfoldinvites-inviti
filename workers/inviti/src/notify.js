// Avviso agli sposi: "Avete N nuove risposte". Parte entro un'ora dalla prima risposta e poi al
// massimo una volta al giorno. Nell'email solo il numero: nomi, esigenze e note restano nell'area
// sposi. L'indirizzo è in n/<invito>.json su R2 (web/src/lib/invitations/notice.ts):
//   { to: [{ email, lang, url, names? }] } oppure { off: true }
// Con un wedding planner i destinatari sono due: lo studio (names: di quali sposi si tratta) e gli sposi.

import { due, idOf } from "./rsvp.js";

const PER_RUN = 10; // limite di richieste per esecuzione su Workers: gli altri all'ora dopo
const PAUSE = 20 * 3_600_000;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

const TEXT = {
  it: {
    subject: (n) => (n === 1 ? "Avete una nuova risposta" : `Avete ${n} nuove risposte`),
    one: "una nuova risposta",
    many: (n) => `${n} nuove risposte`,
    body: "Le trovate nella vostra area, con i totali per ogni giorno di festa.",
    cta: "Vedete chi ci sarà",
    foot: "Vi scriviamo al massimo una volta al giorno. Potete spegnere questi avvisi dalla stessa pagina.",
  },
  en: {
    subject: (n) => (n === 1 ? "You have a new reply" : `You have ${n} new replies`),
    one: "a new reply",
    many: (n) => `${n} new replies`,
    body: "You'll find them in your area, with totals for each day of the celebration.",
    cta: "See who's coming",
    foot: "We write at most once a day. You can turn these notices off from the same page.",
  },
};

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Una email con titolo, testo e pulsante. */
function layout(lang, subject, t, url) {
  const href = new URL(url).href.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return {
    subject,
    text: `${subject}.\n${t.body}\n\n${url}\n\n${t.foot}\n\nUnfold`,
    html: `<!doctype html><html lang="${lang === "en" ? "en" : "it"}"><body style="margin:0;padding:32px 16px;background:#FAF7F2;font-family:Montserrat,Arial,sans-serif;color:#2A2622"><div style="max-width:480px;margin:0 auto;padding:32px 24px;background:#fff;border:1px solid #EDE8E1;border-radius:24px"><h1 style="margin:0 0 12px;font:400 26px Georgia,serif;color:#2F4237">${esc(subject)}</h1><p style="margin:0 0 24px;font-size:15px;line-height:1.55">${t.body}</p><a href="${href}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:#4F6B5A;color:#fff;font-weight:600;font-size:15px;text-decoration:none">${t.cta}</a><p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#7A7068">${t.foot}</p></div></body></html>`,
  };
}

export function noticeEmail(n, lang, url, names) {
  const t = TEXT[lang] ?? TEXT.it;
  return layout(lang, names ? `${names}: ${n === 1 ? t.one : t.many(n)}` : t.subject(n), t, url);
}

const EXPIRY = {
  it: { subject: (names, d) => `L'invito di ${names} resta online fino al ${d}`, body: "Poi agli ospiti resta una pagina di saluto. Scaricate la copia offline: è vostra per sempre e si apre senza internet.", cta: "Scaricate la copia", foot: "Vi scriviamo una volta sola, un mese prima." },
  en: { subject: (names, d) => `${names}'s invitation stays online until ${d}`, body: "After that, guests will only see a farewell page. Download the offline copy: it's yours forever and opens without the internet.", cta: "Download your copy", foot: "We only write once, a month before." },
};

export function expiryEmail({ lang, url, names }, expiresAt) {
  const t = EXPIRY[lang] ?? EXPIRY.it;
  const date = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(expiresAt));
  return layout(lang, t.subject(names, date), t, url);
}

async function send(env, email, mail) {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(env.MAIL_FROM ?? "Unfold <ciao@unfoldinvites.com>");
  const res = await (env.fetch ?? fetch)("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: m[1], email: m[2] }, to: [{ email }], subject: mail.subject, htmlContent: mail.html, textContent: mail.text }),
  }).catch(() => null);
  return res?.ok ? null : (res?.status ?? "rete");
}

/** Un mese prima della scadenza (e/): "scaricate la copia offline". Spedito, il file si cancella. */
export async function remindExpiry(env, readJson, now = new Date()) {
  if (!env.BREVO_API_KEY) return;
  for (const key of await due(env, "e/", now.toISOString().slice(0, 10), PER_RUN)) {
    const target = await readJson(key);
    const to = (target?.to ?? []).filter((x) => EMAIL.test(x?.email ?? ""));
    const sent = await Promise.all(to.map((x) => send(env, x.email, expiryEmail(x, target.expiresAt))));
    if (to.length && sent.every((x) => x !== null)) console.error("Promemoria non inviato", idOf(key), sent[0]);
    else await env.INVITI.delete(key);
  }
}

export async function notifyCouples(env, readTarget, now = new Date()) {
  if (!env.BREVO_API_KEY) return;
  const { results } = await env.RSVP.prepare(
    "SELECT r.invitation_id AS id, count(*) AS n FROM rsvp_responses r LEFT JOIN rsvp_notices s ON s.invitation_id = r.invitation_id WHERE r.updated_at > coalesce(s.sent_at, '') AND coalesce(s.sent_at, '') < ? GROUP BY r.invitation_id ORDER BY min(r.updated_at) LIMIT ?",
  ).bind(new Date(now.getTime() - PAUSE).toISOString(), PER_RUN).all();
  for (const { id, n } of results) {
    const target = await readTarget(id);
    const to = target && !target.off ? (target.to ?? [target]).filter((x) => EMAIL.test(x?.email ?? "")) : [];
    const sent = await Promise.all(to.map((x) => send(env, x.email, noticeEmail(n, x.lang, x.url, x.names))));
    // Si riprova all'ora dopo solo se non è partito nessun avviso: così nessuno lo riceve due volte.
    if (to.length && sent.every((x) => x !== null)) {
      console.error("Avviso non inviato", id, sent[0]);
      continue;
    }
    // Segnato anche con gli avvisi spenti: chi li riaccende non riceve le risposte vecchie.
    await env.RSVP.prepare("INSERT INTO rsvp_notices (invitation_id, sent_at) VALUES (?, ?) ON CONFLICT(invitation_id) DO UPDATE SET sent_at = excluded.sent_at").bind(id, now.toISOString()).run();
  }
}
