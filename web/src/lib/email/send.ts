import "server-only";

// Email della piattaforma (decisione: Brevo). Si usa l'API HTTP di Brevo e non l'SMTP,
// perché l'app andrà su Cloudflare Workers (decisione del 20/12/2026), dove l'SMTP non è comodo.
// In locale le email finiscono in Mailpit (http://127.0.0.1:54324), come quelle dell'accesso.
//   BREVO_API_KEY  chiave API di Brevo (solo staging e produzione, mai nel repository)
//   MAILPIT_URL    solo in locale
//   MAIL_FROM      mittente, es. "Unfold <ciao@unfoldinvites.com>"

export type Email = { to: string; subject: string; text: string; html: string };
export class EmailError extends Error {
  constructor(public code: "unavailable" | "failed") {
    super(code);
  }
}

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

function sender(): { name: string; email: string } {
  const raw = process.env.MAIL_FROM ?? "Unfold <ciao@unfoldinvites.com>";
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(raw);
  return m ? { name: m[1] || "Unfold", email: m[2] } : { name: "Unfold", email: raw.trim() };
}

/** Mailpit solo se è sulla macchina stessa: mai un indirizzo esterno al posto di Brevo. */
function localMailpit(): boolean {
  try {
    const host = new URL(process.env.MAILPIT_URL ?? "").hostname;
    return host === "127.0.0.1" || host === "localhost";
  } catch {
    return false;
  }
}

export async function sendEmail(mail: Email): Promise<void> {
  if (!EMAIL.test(mail.to)) throw new EmailError("failed");
  const from = sender();
  let res: Response;
  try {
    if (process.env.BREVO_API_KEY) {
      res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ sender: from, to: [{ email: mail.to }], subject: mail.subject, htmlContent: mail.html, textContent: mail.text }),
        signal: AbortSignal.timeout(15_000),
      });
    } else if (localMailpit()) {
      res = await fetch(new URL("/api/v1/send", process.env.MAILPIT_URL), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ From: { Email: from.email, Name: from.name }, To: [{ Email: mail.to }], Subject: mail.subject, Text: mail.text, HTML: mail.html }),
        signal: AbortSignal.timeout(15_000),
      });
    } else {
      throw new EmailError("unavailable");
    }
  } catch (e) {
    if (e instanceof EmailError) throw e;
    console.error("[email] invio non riuscito");
    throw new EmailError("failed");
  }
  if (!res.ok) {
    console.error("[email] invio rifiutato", res.status);
    throw new EmailError("failed");
  }
}

/** Testo sicuro dentro l'HTML dell'email. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
