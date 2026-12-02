import "server-only";

export type Email = { to: string; subject: string; text: string; html: string };

const FROM = { email: "ciao@unfoldinvites.com", name: "Unfold" };

/**
 * Invio di un'email.
 * - Con RESEND_API_KEY: Resend (produzione e staging, dove le email sono intercettate).
 * - Senza, fuori dalla produzione: Mailpit locale (http://127.0.0.1:54324), dove le leggono anche i test.
 * - Senza, in produzione: errore (mai fingere un invio).
 */
export async function sendEmail(mail: Email, opts: { fetcher?: typeof fetch } = {}): Promise<void> {
  const f = opts.fetcher ?? fetch;
  const key = process.env.RESEND_API_KEY;
  if (key) {
    const res = await f("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: `${FROM.name} <${FROM.email}>`, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Resend: ${res.status}`);
    return;
  }
  const production = process.env.NODE_ENV === "production" && process.env.UNFOLD_ENV !== "local";
  if (production) throw new Error("Email non configurate (RESEND_API_KEY)");
  const mailpit = (process.env.MAILPIT_URL ?? "http://127.0.0.1:54324").replace(/\/$/, "");
  const res = await f(`${mailpit}/api/v1/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ From: { Email: FROM.email, Name: FROM.name }, To: [{ Email: mail.to }], Subject: mail.subject, Text: mail.text, HTML: mail.html }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mailpit: ${res.status}`);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Email alla coppia approvata: i due codici regalo e come usarli. */
export function applicationApprovedEmail(p: { names: string; invitationCode: string; stdCode: string; siteUrl: string }): Email {
  const catalog = `${p.siteUrl.replace(/\/$/, "")}/catalogo`;
  const text = [
    `Ciao ${p.names},`,
    "",
    "la vostra candidatura è stata accettata: ecco i vostri codici regalo.",
    "",
    `Invito di matrimonio (anche Complete): ${p.invitationCode}`,
    `Save the Date: ${p.stdCode}`,
    "",
    `Scegliete la busta su ${catalog}, create la bozza gratis e, quando siete pronti, inserite il codice nella pagina "Pubblicate".`,
    "Ogni codice vale una volta sola.",
    "",
    "In cambio vi chiediamo una breve video-recensione, quando l'invito è online.",
    "",
    "Unfold",
  ].join("\n");
  const html = `<div style="font-family:Georgia,serif;color:#1F2A22;font-size:16px;line-height:1.6;max-width:520px">
<p>Ciao ${esc(p.names)},</p>
<p>la vostra candidatura è stata accettata: ecco i vostri codici regalo.</p>
<table style="border-collapse:collapse;margin:16px 0">
<tr><td style="padding:6px 16px 6px 0">Invito di matrimonio (anche Complete)</td><td style="font-family:monospace;font-size:18px">${esc(p.invitationCode)}</td></tr>
<tr><td style="padding:6px 16px 6px 0">Save the Date</td><td style="font-family:monospace;font-size:18px">${esc(p.stdCode)}</td></tr>
</table>
<p>Scegliete la busta nel <a href="${esc(catalog)}" style="color:#3E5547">catalogo</a>, create la bozza gratis e, quando siete pronti, inserite il codice nella pagina "Pubblicate". Ogni codice vale una volta sola.</p>
<p>In cambio vi chiediamo una breve video-recensione, quando l'invito è online.</p>
<p>Unfold</p></div>`;
  return { to: "", subject: "I vostri codici regalo Unfold", text, html };
}

/** Avviso: bozza mai pubblicata, cancellata tra 30 giorni se non la si apre. */
export function draftDeletionEmail(p: { couple: string; date: string; siteUrl: string }): Omit<Email, "to"> {
  const area = `${p.siteUrl.replace(/\/$/, "")}/area`;
  const text = [
    "Ciao,",
    "",
    `la bozza dell'invito di ${p.couple} non viene modificata da quasi un anno e non è mai stata pubblicata.`,
    `Se non la aprite, il ${p.date} la cancelleremo insieme alle sue foto.`,
    "",
    `Per tenerla basta aprirla dall'area clienti: ${area}`,
    "",
    "Unfold",
  ].join("\n");
  const html = `<div style="font-family:Georgia,serif;color:#1F2A22;font-size:16px;line-height:1.6;max-width:520px">
<p>Ciao,</p>
<p>la bozza dell'invito di <b>${esc(p.couple)}</b> non viene modificata da quasi un anno e non è mai stata pubblicata.
Se non la aprite, il <b>${esc(p.date)}</b> la cancelleremo insieme alle sue foto.</p>
<p>Per tenerla basta aprirla dall'<a href="${esc(area)}" style="color:#3E5547">area clienti</a>.</p>
<p>Unfold</p></div>`;
  return { subject: "La vostra bozza verrà cancellata tra 30 giorni", text, html };
}
