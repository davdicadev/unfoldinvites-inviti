"use client";

import { useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button, useToast } from "@/components/ui";
import { readSpreadsheet, SpreadsheetError } from "@/lib/client/spreadsheet";
import { importGuests } from "@/lib/guests/actions";
import { planImport, type ImportPlan } from "@/lib/guests/import-rules";
import type { DayKey } from "@/lib/guests/rules";
import styles from "./page.module.css";

const MAX = 500;
const SAMPLE = "Nucleo;Persone;Tavolo\r\nFamiglia Ferri;4;3\r\nZii di Sofia;2;1\r\n";

/** Import dell'elenco ospiti da Excel o CSV: si legge qui, si controlla, poi si aggiunge. */
export function GuestImport({ id, days }: { id: string; days: Array<{ key: DayKey; label: string }> }) {
  const t = useTranslations("pro.import");
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [pending, start] = useTransition();

  const read = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    setPlan(null);
    setError(null);
    try {
      const next = planImport(await readSpreadsheet(file), days.map((d) => d.key));
      if (!next.guests.length) setError("empty");
      else if (next.guests.length > MAX) setError("tooMany");
      else setPlan(next);
    } catch (e) {
      setError(e instanceof SpreadsheetError ? e.code : "format");
    }
    setReading(false);
    if (input.current) input.current.value = "";
  };
  const add = () =>
    start(async () => {
      const res = await importGuests(id, plan!.guests).catch(() => null);
      if (!res?.ok) return setError(res?.reason === "limit" ? "limit" : "failed");
      toast.show(t("done", { added: res.added, skipped: res.skipped }));
      setPlan(null);
      setOpen(false);
    });
  const g = useTranslations("guests");
  if (!open)
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {t("cta")}
      </Button>
    );
  return (
    <section className={styles.form} aria-labelledby="importa">
      <h2 id="importa" className={styles.formTitle}>
        {t("title")}
      </h2>
      <p className={styles.importText}>
        {t("text")}{" "}
        <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(`\uFEFF${SAMPLE}`)}`} download="ospiti.csv">
          {t("sample")}
        </a>
      </p>
      <input ref={input} type="file" accept=".xlsx,.csv,text/csv" className="sr-only" tabIndex={-1} aria-label={t("choose")} onChange={(e) => void read(e.target.files?.[0])} />
      <div role="status" className={styles.importText}>
        {reading && t("reading")}
        {plan && (
          <>
            <strong>{t("found", { n: plan.guests.length, people: plan.guests.reduce((n, x) => n + x.people, 0) })}</strong>
            <ul className={styles.importList}>
              {plan.guests.slice(0, 4).map((x, i) => (
                <li key={i}>
                  {x.name} · {x.people}
                  {x.table && ` · ${x.table}`}
                </li>
              ))}
              {plan.guests.length > 4 && <li>…</li>}
            </ul>
            {plan.bad.length > 0 && <p>{t("bad", { rows: plan.bad.slice(0, 20).join(", ") })}</p>}
            {days.length > 1 && <p>{t("allDays")}</p>}
          </>
        )}
      </div>
      {error && (
        <p role="alert" className={styles.error}>
          {error === "limit" ? g("form.limit") : error === "failed" ? g("failed") : t(`errors.${error}`)}
        </p>
      )}
      <div className={styles.formActions}>
        {plan ? (
          <Button loading={pending} onClick={add}>
            {t("add", { n: plan.guests.length })}
          </Button>
        ) : (
          <Button onClick={() => input.current?.click()}>{t("choose")}</Button>
        )}
        <Button variant="secondary" onClick={() => (setPlan(null), setError(null), setOpen(false))}>
          {t("close")}
        </Button>
      </div>
    </section>
  );
}
