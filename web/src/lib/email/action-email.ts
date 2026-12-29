import { escapeHtml, type Email } from "./send";

const P = "margin:0 0 18px;font-size:15px;line-height:1.6";

/** Email con titolo, testo e un pulsante, nello stile della piattaforma. */
export function actionEmail(p: { to: string; lang: string; title: string; hello?: string; body: string[]; cta: string; url: string; foot?: string }): Email {
  const text = [p.hello, ...p.body, p.url, p.foot, "Unfold"].filter(Boolean).join("\n\n");
  const lines = [p.hello, ...p.body].filter(Boolean).map((l) => `<p style="${P}">${escapeHtml(l!)}</p>`).join("");
  return {
    to: p.to,
    subject: p.title,
    text,
    html: `<!doctype html><html lang="${p.lang === "en" ? "en" : "it"}"><body style="margin:0;padding:32px 16px;background:#FAF7F2;font-family:Montserrat,Arial,sans-serif;color:#2A2622"><div style="max-width:480px;margin:0 auto;padding:32px 24px;background:#fff;border:1px solid #EDE8E1;border-radius:24px"><h1 style="margin:0 0 16px;font:400 26px/1.25 Georgia,serif;color:#2F4237">${escapeHtml(p.title)}</h1>${lines}<a href="${escapeHtml(p.url)}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:#4F6B5A;color:#fff;font-weight:600;font-size:15px;text-decoration:none">${escapeHtml(p.cta)}</a>${p.foot ? `<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#7A7068">${escapeHtml(p.foot)}</p>` : ""}</div></body></html>`,
  };
}
