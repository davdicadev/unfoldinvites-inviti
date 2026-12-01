"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

export function ShareLinks({ url, display, shareText, emailSubject }: { url: string; display: string; shareText: string; emailSubject: string }) {
  const t = useTranslations("published");
  const [copied, setCopied] = useState(false);
  const text = shareText;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* gli appunti possono essere bloccati: il link resta selezionabile */
    }
  };
  return (
    <div className="share">
      <div className="share__link">
        <span className="share__url" data-testid="published-url">{display}</span>
        <button type="button" className="pill pill-sm" onClick={copy} aria-live="polite">{copied ? t("copied") : t("copy")}</button>
      </div>
      <div className="share__grid">
        <a className="card share__btn" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener">{t("whatsapp")}</a>
        <a className="card share__btn" href={`mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(text)}`}>{t("email")}</a>
      </div>
    </div>
  );
}
