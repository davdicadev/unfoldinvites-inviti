"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { PhoneFrame } from "@/components/invite/PhoneFrame";
import { Button, Segmented, useToast } from "@/components/ui";
import { cn } from "@/lib/cn";
import { approveReview, commentReview } from "@/lib/pro/review-actions";
import type { ReviewComment } from "@/lib/pro/review";
import styles from "./page.module.css";

type Props = {
  token: string;
  languages: string[];
  partners: [string, string];
  sections: Array<{ ref: string; label: string }>;
  comments: ReviewComment[];
  /** Già approvato o online: si guarda soltanto. */
  closed: boolean;
  note: string;
  head: ReactNode;
};

const PIN = "unfold-pin";

export function ReviewScreen({ token, languages, partners, sections, comments, closed, note, head }: Props) {
  const t = useTranslations("approve");
  const toast = useToast();
  const box = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [lang, setLang] = useState(languages[0] ?? "it");
  const [picking, setPicking] = useState(false);
  const [section, setSection] = useState("");
  const [body, setBody] = useState("");
  const [author, setAuthor] = useState(partners[0]);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const labels = useMemo(() => new Map(sections.map((s) => [s.ref, s.label])), [sections]);
  const src = `/frame/approva/${token}?lang=${lang}`;
  const doc = useCallback(() => box.current?.querySelector("iframe")?.contentDocument ?? null, []);

  // Numeri dei commenti sulle sezioni dell'invito (stili via CSSOM: la CSP non ammette style="").
  const pins = useCallback(() => {
    const d = doc();
    if (!d) return;
    d.querySelectorAll(`.${PIN}`).forEach((p) => p.remove());
    comments.forEach((c, i) => {
      const target = c.section && c.status === "open" ? d.getElementById(c.section) : null;
      if (!target) return;
      const pin = d.createElement("span");
      pin.className = PIN;
      pin.textContent = String(i + 1);
      const before = target.querySelectorAll(`:scope > .${PIN}`).length;
      const css: Record<string, string> = {
        position: "absolute", top: `${14 + before * 38}px`, right: "12px", "z-index": "50", display: "grid", "place-items": "center", width: "30px", height: "30px",
        "border-radius": "50%", background: "#c9a227", color: "#fff", font: "600 14px/1 system-ui, sans-serif", "box-shadow": "0 0 0 5px rgba(201,162,39,.25)",
      };
      for (const [k, v] of Object.entries(css)) pin.style.setProperty(k, v);
      if (d.defaultView?.getComputedStyle(target).position === "static") target.style.setProperty("position", "relative");
      target.append(pin);
    });
  }, [comments, doc]);

  // Mentre si commenta, un tocco nell'invito sceglie la sezione invece di aprire link e pulsanti.
  useEffect(() => {
    const frame = box.current?.querySelector("iframe");
    if (!frame) return;
    let clean = () => {};
    const attach = () => {
      clean();
      const d = frame.contentDocument;
      if (!d) return;
      pins();
      if (!picking) return;
      const pick = (e: Event) => {
        const el = (e.target as Element | null)?.closest?.("[data-section]");
        if (!el) return; // la busta si deve poter aprire
        e.preventDefault();
        e.stopPropagation();
        setSection(labels.has(el.id) ? el.id : "");
        form.current?.querySelector("textarea")?.focus();
        form.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      };
      d.addEventListener("click", pick, true);
      clean = () => d.removeEventListener("click", pick, true);
    };
    if (frame.contentDocument?.readyState === "complete") attach();
    frame.addEventListener("load", attach);
    return () => {
      clean();
      frame.removeEventListener("load", attach);
    };
  }, [picking, pins, labels, src]);

  const show = (ref: string) => {
    const d = doc();
    d?.getElementById(ref)?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    start(async () => {
      const res = await commentReview(token, section, body, author).catch(() => null);
      if (!res?.ok) return setError(res?.error ?? "generic");
      setError(null);
      setBody("");
      setSection("");
      setPicking(false);
      toast.show(t("sent"));
    });
  };
  const approve = () => {
    if (!asking) return setAsking(true);
    setAsking(false);
    start(async () => {
      const res = await approveReview(token).catch(() => null);
      setError(res?.ok ? null : (res?.error ?? "generic"));
      if (res?.ok) window.scrollTo({ top: 0 });
    });
  };

  return (
    <div className={styles.page}>
      <div className={styles.side}>
        {head}
        {(comments.length > 0 || !closed) && (
          <section className={styles.comments} aria-labelledby="commenti">
            <h2 id="commenti">
              {t("list")}
              {comments.length > 0 && ` · ${comments.length}`}
            </h2>
            {comments.length ? (
              <ol>
                {comments.map((c, i) => (
                  <li key={c.id} data-done={c.status === "resolved" || undefined}>
                    <span className={styles.pin}>{i + 1}</span>
                    <div>
                      <p>{c.body}</p>
                      <small>
                        {c.author && `${c.author} · `}
                        {labels.has(c.section) ? (
                          <button type="button" onClick={() => show(c.section)}>
                            {labels.get(c.section)}
                          </button>
                        ) : (
                          t("whole")
                        )}
                        {c.status === "resolved" && ` · ${t("done")}`}
                      </small>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className={styles.small}>{t("none")}</p>
            )}
          </section>
        )}
        {!closed && (
          <div className={styles.bar}>
            {picking ? (
              <form ref={form} className={styles.form} onSubmit={send}>
                <p className={styles.small}>{t("pick")}</p>
                <label>
                  {t("where")}
                  <select value={section} onChange={(e) => (setSection(e.target.value), e.target.value && show(e.target.value))}>
                    <option value="">{t("whole")}</option>
                    {sections.map((s) => (
                      <option key={s.ref} value={s.ref}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("what")}
                  <textarea value={body} rows={3} maxLength={2000} required onChange={(e) => setBody(e.target.value)} />
                </label>
                <Segmented mode="radio" label={t("author")} options={[...new Set([...partners, t("both")])].map((v) => ({ value: v, label: v }))} value={author} onChange={setAuthor} />
                <div className={styles.actions}>
                  <Button variant="secondary" onClick={() => setPicking(false)}>
                    {t("cancel")}
                  </Button>
                  <Button type="submit" loading={pending} disabled={!body.trim()}>
                    {t("send")}
                  </Button>
                </div>
              </form>
            ) : (
              <div className={styles.actions}>
                <Button variant="secondary" onClick={() => setPicking(true)}>
                  {t("comment")}
                </Button>
                <Button loading={pending} onBlur={() => setAsking(false)} onClick={approve}>
                  {t(asking ? "approveConfirm" : "approve")}
                </Button>
              </div>
            )}
            {error && (
              <p role="alert" className={styles.error}>
                {t(`errors.${error}`)}
              </p>
            )}
            {!picking && <p className={styles.small}>{asking ? note : t("foot")}</p>}
          </div>
        )}
      </div>
      <div ref={box} className={styles.stage}>
        {languages.length > 1 && (
          <div role="group" aria-label={t("language")} className={styles.langs}>
            {languages.map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        )}
        <PhoneFrame className={cn(styles.phone, picking && styles.picking)} src={src} title={t("frame")} lang={lang} />
      </div>
    </div>
  );
}
