"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { PhoneFrame } from "@/components/invite/PhoneFrame";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { sendPreviewToMe } from "@/lib/editor/preview-actions";
import styles from "./Preview.module.css";

type Send = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; to: string } | { kind: "error"; reason: string };

export function PreviewScreen({ id, languages, backHref, editing, next }: { id: string; languages: string[]; backHref: string; editing: boolean; next: { href: string; studio: boolean } | null }) {
  const t = useTranslations("preview");
  const [lang, setLang] = useState(languages[0] ?? "it");
  const [send, setSend] = useState<Send>({ kind: "idle" });

  const sendToMe = async () => {
    setSend({ kind: "sending" });
    const res = await sendPreviewToMe(id).catch(() => ({ ok: false as const, reason: "failed" as const }));
    setSend(res.ok ? { kind: "sent", to: res.to } : { kind: "error", reason: res.reason });
  };

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <Link href={backHref} className={styles.back}>
          <Icon name="arrowLeft" size={16} /> {t(editing ? "edit" : "back")}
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

      <main className={styles.main}>
        <h1 className={`title ${styles.title}`}>{t("metaTitle")}</h1>
        <div className={styles.stage}>
        <PhoneFrame className={styles.phone} src={`/frame/invito/${id}?lang=${lang}`} title={t("frameTitle")} lang={lang} />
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
          {next && (
            <Link href={next.href} className={styles.primary}>
              {t(next.studio ? "toStudio" : "publish")} <Icon name="arrowRight" size={16} />
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
