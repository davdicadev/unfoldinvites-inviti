"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { Button, Card } from "@/components/ui";
import { askHelp } from "./actions";
import styles from "./Assistant.module.css";

type Turn = { q: string; a: string; email: boolean; failed?: boolean };

/** Assistente AI: domande e risposte su questa pagina; quando non basta, propone l'email. */
export function Assistant({ email }: { email: string }) {
  const t = useTranslations("help.assistant");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const field = useRef<HTMLTextAreaElement>(null);

  const ask = (q: string) => {
    if (!q.trim() || pending) return;
    setAsking(q.trim());
    setQuestion("");
    start(async () => {
      const res = await askHelp(q, turns.filter((x) => !x.failed).map(({ q, a }) => ({ q, a }))).catch(() => null);
      setTurns((all) => [...all, res?.ok ? { q: q.trim(), a: res.answer, email: res.email } : { q: q.trim(), a: t(res && !res.ok && res.limit ? "limit" : "failed"), email: true, failed: true }]);
      setAsking(null);
      field.current?.focus();
    });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(question);
  };

  return (
    <Card>
      <h2 className={styles.title}>{t("title")}</h2>
      <p className={styles.intro}>{t("intro")}</p>
      <div className={styles.talk} aria-live="polite">
        {turns.map((x, i) => (
          <div key={i} className={styles.turn}>
            <p className={styles.question}>{x.q}</p>
            <div className={styles.answer}>
              <p>{x.a}</p>
              {x.email && (
                <a href={`mailto:${email}?${new URLSearchParams({ subject: "Unfold", body: x.q }).toString().replace(/\+/g, "%20")}`}>{t("write")}</a>
              )}
            </div>
          </div>
        ))}
        {asking && (
          <div className={styles.turn}>
            <p className={styles.question}>{asking}</p>
            <p className={styles.waiting}>{t("waiting")}</p>
          </div>
        )}
      </div>
      {!turns.length && !asking && (
        <div className={styles.examples}>
          {(["1", "2", "3"] as const).map((k) => (
            <button key={k} type="button" onClick={() => ask(t(`example${k}`))}>
              {t(`example${k}`)}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className={styles.form}>
        <label htmlFor="domanda">{t("label")}</label>
        <textarea
          id="domanda"
          ref={field}
          rows={2}
          maxLength={500}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
          }}
        />
        <Button type="submit" disabled={!question.trim()} loading={pending}>
          {t("ask")}
        </Button>
      </form>
      <p className={styles.note}>{t("note")}</p>
    </Card>
  );
}
