// Avviso agli sposi: "Avete N nuove risposte". Parte entro un'ora dalla prima risposta e poi al
// massimo una volta al giorno. Nell'email solo il numero: nomi, esigenze e note restano nell'area
// sposi. L'indirizzo è in n/<invito>.json su R2 (web/src/lib/invitations/notice.ts):
//   { email, lang, url } oppure { off: true }

const PER_RUN = 10; // limite di richieste per esecuzione su Workers: gli altri all'ora dopo
const PAUSE = 20 * 3_600_000;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

const TEXT = {
  it: {
    subject: (n) => (n === 1 ? "Avete una nuova risposta" : `Avete ${n} nuove risposte`),
    body: "Le trovate nella vostra area sposi, con i totali per ogni giorno di festa.",
    cta: "Vedete chi ci sarà",
    foot: "Vi scriviamo al massimo una volta al giorno. Potete spegnere questi avvisi dalla stessa pagina.",
  },
  en: {
    subject: (n) => (n === 1 ? "You have a new reply" : `You have ${n} new replies`),
    body: "You'll find them in your area, with totals for each day of the celebration.",
    cta: "See who's coming",
    foot: "We write at most once a day. You can turn these notices off from the same page.",
  },
};

export function noticeEmail(n, lang, url) {
  const t = TEXT[lang] ?? TEXT.it;
  const href = new URL(url).href.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return {
    subject: t.subject(n),
    text: `${t.subject(n)}.\n${t.body}\n\n${url}\n\n${t.foot}\n\nUnfold`,
    html: `<!doctype html><html lang="${lang === "en" ? "en" : "it"}"><body style="margin:0;padding:32px 16px;background:#FAF7F2;font-family:Montserrat,Arial,sans-serif;color:#2A2622"><div style="max-width:480px;margin:0 auto;padding:32px 24px;background:#fff;border:1px solid #EDE8E1;border-radius:24px"><h1 style="margin:0 0 12px;font:400 26px Georgia,serif;color:#2F4237">${t.subject(n)}</h1><p style="margin:0 0 24px;font-size:15px;line-height:1.55">${t.body}</p><a href="${href}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:#4F6B5A;color:#fff;font-weight:600;font-size:15px;text-decoration:none">${t.cta}</a><p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#7A7068">${t.foot}</p></div></body></html>`,
  };
}

export async function notifyCouples(env, readTarget, now = new Date()) {
  if (!env.BREVO_API_KEY) return;
  const { results } = await env.RSVP.prepare(
    "SELECT r.invitation_id AS id, count(*) AS n FROM rsvp_responses r LEFT JOIN rsvp_notices s ON s.invitation_id = r.invitation_id WHERE r.updated_at > coalesce(s.sent_at, '') AND coalesce(s.sent_at, '') < ? GROUP BY r.invitation_id ORDER BY min(r.updated_at) LIMIT ?",
  ).bind(new Date(now.getTime() - PAUSE).toISOString(), PER_RUN).all();
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(env.MAIL_FROM ?? "Unfold <ciao@unfoldinvites.com>");
  for (const { id, n } of results) {
    const target = await readTarget(id);
    if (target && !target.off && EMAIL.test(target.email ?? "")) {
      const mail = noticeEmail(n, target.lang, target.url);
      const res = await (env.fetch ?? fetch)("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ sender: { name: m[1], email: m[2] }, to: [{ email: target.email }], subject: mail.subject, htmlContent: mail.html, textContent: mail.text }),
      }).catch(() => null);
      if (!res?.ok) {
        // Si riprova all'ora dopo.
        console.error("Avviso non inviato", id, res?.status ?? "rete");
        continue;
      }
    }
    // Segnato anche con gli avvisi spenti: chi li riaccende non riceve le risposte vecchie.
    await env.RSVP.prepare("INSERT INTO rsvp_notices (invitation_id, sent_at) VALUES (?, ?) ON CONFLICT(invitation_id) DO UPDATE SET sent_at = excluded.sent_at").bind(id, now.toISOString()).run();
  }
}
