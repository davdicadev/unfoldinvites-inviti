"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CONSENT_COOKIE, CONSENT_MAX_AGE, parseConsent, serializeConsent, type Consent } from "@/lib/consent";

const OPEN_EVENT = "unfold:cookie-settings";

function readConsent(): Consent | null {
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${CONSENT_COOKIE}=`))?.slice(CONSENT_COOKIE.length + 1);
  return parseConsent(raw);
}

function saveConsent(stats: boolean, marketing: boolean) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${serializeConsent({ stats, marketing })}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${secure}`;
}

/**
 * Banner dei cookie. Compare finché non c'è una scelta; "Rifiuta" e la chiusura valgono
 * come rifiuto (linee guida del Garante). Si riapre con "Impostazioni cookie".
 */
export function CookieBanner({ initialOpen = false }: { initialOpen?: boolean }) {
  const t = useTranslations("cookies");
  // Il server sa già se manca la scelta: il banner arriva con la pagina, senza comparire dopo.
  const [open, setOpen] = useState(initialOpen);
  const [details, setDetails] = useState(false);
  const [stats, setStats] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    // Pagine in cache senza il cookie: si controlla anche nel browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!readConsent()) setOpen(true);
    const reopen = () => {
      const cur = readConsent();
      setStats(cur?.stats ?? false);
      setMarketing(cur?.marketing ?? false);
      setDetails(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  if (!open) return null;
  const done = (s: boolean, m: boolean) => { saveConsent(s, m); setOpen(false); setDetails(false); };

  return (
    <section className="cookie-banner" role="dialog" aria-modal="false" aria-labelledby="cookie-title" data-testid="cookie-banner">
      <button type="button" className="cookie-banner__close" aria-label={t("closeReject")} onClick={() => done(false, false)}>×</button>
      <h2 id="cookie-title" className="cookie-banner__title">{t("title")}</h2>
      <p className="cookie-banner__text">
        {t("text")} <Link href="/cookie">{t("policy")}</Link>
      </p>
      {details ? (
        <fieldset className="cookie-banner__choices">
          <legend className="visually-hidden">{t("choices")}</legend>
          <label className="check"><input type="checkbox" checked disabled /> <span><b>{t("necessary")}</b> · {t("necessaryHint")}</span></label>
          <label className="check"><input type="checkbox" name="stats" checked={stats} onChange={(e) => setStats(e.target.checked)} /> <span><b>{t("stats")}</b> · {t("statsHint")}</span></label>
          <label className="check"><input type="checkbox" name="marketing" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} /> <span><b>{t("marketing")}</b> · {t("marketingHint")}</span></label>
        </fieldset>
      ) : null}
      {/* Rifiutare e accettare hanno lo stesso peso visivo (linee guida del Garante e dell'EDPB). */}
      <div className="cookie-banner__actions">
        <button type="button" className="pill pill-sm pill-outline" onClick={() => done(false, false)}>{t("reject")}</button>
        {details
          ? <button type="button" className="pill pill-sm pill-outline" onClick={() => done(stats, marketing)}>{t("save")}</button>
          : <button type="button" className="pill pill-sm pill-outline" onClick={() => setDetails(true)}>{t("customize")}</button>}
        <button type="button" className="pill pill-sm pill-outline" onClick={() => done(true, true)}>{t("acceptAll")}</button>
      </div>
    </section>
  );
}

/** "Impostazioni cookie": riapre il banner con le scelte attuali. */
export function CookieSettingsButton({ className = "link-serif" }: { className?: string }) {
  const t = useTranslations("cookies");
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>{t("settings")}</button>;
}
