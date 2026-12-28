"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { sendPreviewToMe } from "@/lib/editor/preview-actions";
import styles from "./Preview.module.css";

/** Larghezza del telefono per cui è disegnato l'invito: dentro la cornice si rimpicciolisce. */
const PHONE_WIDTH = 390;

type Send = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; to: string } | { kind: "error"; reason: string };

/** included: Save the Date o Pop-Up incluso nel Complete (modifica e pubblicazione arrivano dopo). */
export function PreviewScreen({ id, languages, backHref, included = false }: { id: string; languages: string[]; backHref: string; included?: boolean }) {
  const t = useTranslations("preview");
  const [lang, setLang] = useState(languages[0] ?? "it");
  const [send, setSend] = useState<Send>({ kind: "idle" });
  const screen = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  // L'invito si disegna a 390 px e si rimpicciolisce per stare nella cornice (CSSOM: niente style="").
  useEffect(() => {
    const box = screen.current;
    const el = frame.current;
    if (!box || !el) return;
    const fit = () => {
      const scale = box.clientWidth / PHONE_WIDTH;
      el.style.setProperty("--scale", String(scale));
      el.style.setProperty("height", `${box.clientHeight / scale}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const sendToMe = async () => {
    setSend({ kind: "sending" });
    const res = await sendPreviewToMe(id).catch(() => ({ ok: false as const, reason: "failed" as const }));
    setSend(res.ok ? { kind: "sent", to: res.to } : { kind: "error", reason: res.reason });
  };

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <Link href={backHref} className={styles.back}>
          <Icon name="arrowLeft" size={16} /> {t("edit")}
        </Link>
        {languages.length > 1 && (
          <div role="group" aria-label={t("language")} className={styles.langs}>
            {languages.map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} className={cn(styles.lang, lang === l && styles.langOn)} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className={styles.stage}>
        <h1 className="sr-only">{t("metaTitle")}</h1>
        <div className={styles.phone}>
          <div ref={screen} className={styles.screen}>
            <iframe ref={frame} key={lang} className={styles.frame} src={`/frame/invito/${id}?lang=${lang}`} title={t("frameTitle")} lang={lang} />
          </div>
        </div>
        <p className={styles.caption}>{t("caption")}</p>
      </main>

      <footer className={styles.bottom}>
        <p role="status" aria-live="polite" className={cn(styles.note, send.kind === "error" && styles.noteBad)}>
          {send.kind === "sent" ? t("sent", { email: send.to }) : send.kind === "error" ? t(`errors.${["limit", "unavailable"].includes(send.reason) ? send.reason : "failed"}`) : ""}
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={() => void sendToMe()} disabled={send.kind === "sending"}>
            {send.kind === "sending" ? <span className={styles.spinner} aria-hidden="true" /> : null}
            {t("sendToMe")}
          </button>
          {included ? (
            <Link href="/app" className={styles.primary}>
              {t("backHome")} <Icon name="arrowRight" size={16} />
            </Link>
          ) : (
            <Link href={`/app/inviti/${id}/pubblica`} className={styles.primary}>
              {t("publish")} <Icon name="arrowRight" size={16} />
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
