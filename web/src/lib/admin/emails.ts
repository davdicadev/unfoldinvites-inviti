import type { Email } from "@/lib/email/send";
import { escapeHtml } from "@/lib/email/send";

const TEXT = {
  it: {
    subject: "Il vostro invito Unfold è in regalo",
    hello: (n: string) => (n ? `Ciao ${n},` : "Ciao,"),
    body: "si è liberato un posto: il vostro invito di matrimonio, in versione Complete, è in regalo. Usate questo codice quando siete pronti a pubblicare.",
    until: (d: string) => `Vale una volta sola, fino al ${d}.`,
    cta: "Create il vostro invito",
  },
  en: {
    subject: "Your Unfold invitation is a gift",
    hello: (n: string) => (n ? `Hi ${n},` : "Hi,"),
    body: "a place has opened up: your wedding invitation, in the Complete version, is a gift. Use this code when you're ready to publish.",
    until: (d: string) => `It works once, until ${d}.`,
    cta: "Create your invitation",
  },
};

export function giftCodeEmail(p: { to: string; name: string | null; code: string; locale: string; expiresAt: string; origin: string }): Email {
  const lang = p.locale === "en" ? "en" : "it";
  const t = TEXT[lang];
  // expires_at è la mezzanotte dopo l'ultimo giorno valido.
  const date = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" }).format(new Date(Date.parse(p.expiresAt) - 1000));
  const name = p.name?.trim() ?? "";
  const url = `${p.origin}/app${lang === "en" ? "?lang=en" : ""}`;
  return {
    to: p.to,
    subject: t.subject,
    text: `${t.hello(name)}\n${t.body}\n\n${p.code}\n\n${t.until(date)}\n${url}\n\nUnfold`,
    html: `<!doctype html><html lang="${lang}"><body style="margin:0;padding:32px 16px;background:#FAF7F2;font-family:Montserrat,Arial,sans-serif;color:#2A2622"><div style="max-width:480px;margin:0 auto;padding:32px 24px;background:#fff;border:1px solid #EDE8E1;border-radius:24px"><h1 style="margin:0 0 16px;font:400 26px Georgia,serif;color:#2F4237">${t.subject}</h1><p style="margin:0 0 20px;font-size:15px;line-height:1.55">${escapeHtml(t.hello(name))}<br>${t.body}</p><p style="margin:0 0 12px;padding:18px;border-radius:18px;background:#E4EBE6;text-align:center;font-size:22px;font-weight:600;letter-spacing:.08em;color:#2F4237">${escapeHtml(p.code)}</p><p style="margin:0 0 24px;font-size:13px;color:#7A7068">${t.until(date)}</p><a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:#4F6B5A;color:#fff;font-weight:600;font-size:15px;text-decoration:none">${t.cta}</a></div></body></html>`,
  };
}
