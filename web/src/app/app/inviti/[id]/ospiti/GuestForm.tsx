"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, Field, useToast } from "@/components/ui";
import { saveGuest } from "@/lib/guests/actions";
import { cleanGuest, GUEST_NAME_MAX, PEOPLE_MAX, TABLE_MAX, type DayKey, type Guest } from "@/lib/guests/rules";
import styles from "./page.module.css";

/** Aggiunge o modifica un nucleo. Dopo "Aggiungi" il modulo resta aperto, pronto per il prossimo. */
export function GuestForm({ invitationId, days, guest, onDone }: { invitationId: string; days: Array<{ key: DayKey; label: string }>; guest: Guest | null; onDone: () => void }) {
  const t = useTranslations("guests");
  const toast = useToast();
  const [pending, start] = useTransition();
  const [name, setName] = useState(guest?.name ?? "");
  const [people, setPeople] = useState(String(guest?.people ?? 2));
  const [table, setTable] = useState(guest?.table ?? "");
  // Giorni che ora non ci sono (festa tornata a un giorno) restano com'erano.
  const [chosen, setChosen] = useState<DayKey[]>(guest?.days ?? days.map((d) => d.key));
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { name, people: Number(people), table, days: chosen };
    if (!cleanGuest(input) || !days.some((d) => chosen.includes(d.key))) return setError(t("form.invalid", { max: PEOPLE_MAX }));
    setError(null);
    start(async () => {
      const res = await saveGuest(invitationId, guest?.id ?? null, input).catch(() => null);
      if (!res?.ok) return setError(res?.reason === "limit" ? t("form.limit") : t("failed"));
      toast.show(t(guest ? "form.saved" : "form.added"));
      if (guest) return onDone();
      setName("");
      setTable("");
      document.getElementById("nucleo-nome")?.focus();
    });
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <h2 className={styles.formTitle}>{t(guest ? "form.editTitle" : "form.title")}</h2>
      <Field id="nucleo-nome" label={t("form.name")} hint={t("form.nameHint")} value={name} maxLength={GUEST_NAME_MAX} autoComplete="off" onChange={(e) => setName(e.target.value)} />
      <div className={styles.formRow}>
        <Field label={t("form.people")} type="number" inputMode="numeric" min={1} max={PEOPLE_MAX} value={people} onChange={(e) => setPeople(e.target.value)} />
        <Field label={t("form.table")} placeholder={t("form.optional")} value={table} maxLength={TABLE_MAX} autoComplete="off" onChange={(e) => setTable(e.target.value)} />
      </div>
      {days.length > 1 && (
        <fieldset className={styles.formDays}>
          <legend>{t("form.days")}</legend>
          {days.map((d) => (
            <label key={d.key}>
              <input type="checkbox" checked={chosen.includes(d.key)} onChange={(e) => setChosen((c) => (e.target.checked ? [...c, d.key] : c.filter((k) => k !== d.key)))} />
              {d.label}
            </label>
          ))}
        </fieldset>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.formActions}>
        <Button type="submit" loading={pending}>
          {t(guest ? "form.save" : "form.submit")}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          {t("form.close")}
        </Button>
      </div>
    </form>
  );
}
