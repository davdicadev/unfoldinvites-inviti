"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, Field, Segmented, useToast } from "@/components/ui";
import type { ProResult } from "@/lib/pro/actions";
import { STUDIO_NAME_MAX, WEDDINGS_PER_YEAR, ZONE_MAX } from "@/lib/pro/rules";
import styles from "./Pro.module.css";

type Values = { name: string; email: string; zone: string; weddings: string; person: string };

/** Dati dello studio: primo passo dell'ingresso (WP-Benvenuto) e pagina "Profilo dello studio". */
export function StudioForm({ initial, action, submit, next, fields = true }: { initial: Values; action: (form: FormData) => Promise<ProResult>; submit: string; /** Dove si va dopo; senza, resta qui. */ next?: string; /** false: solo il proprio nome (collaboratori). */ fields?: boolean }) {
  const t = useTranslations("pro");
  const router = useRouter();
  const toast = useToast();
  const [weddings, setWeddings] = useState(initial.weddings);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.set("weddings", weddings);
    start(async () => {
      const res = await action(form).catch(() => null);
      if (!res?.ok) return setError(res?.error ?? "generic");
      setError(null);
      if (next) router.push(next);
      else toast.show(t("studio.saved"));
    });
  };
  const err = (k: string) => (error === k ? t(`errors.${k}`) : undefined);
  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {fields && (
        <>
          <Field name="name" label={t("welcome.name")} placeholder={t("welcome.namePlaceholder")} defaultValue={initial.name} maxLength={STUDIO_NAME_MAX} autoComplete="organization" error={err("studioName")} />
          <Field name="email" type="email" label={t("welcome.email")} placeholder={t("welcome.emailPlaceholder")} defaultValue={initial.email} maxLength={254} autoComplete="email" error={err("email")} />
          <Field name="zone" label={t("welcome.zone")} placeholder={t("welcome.zonePlaceholder")} defaultValue={initial.zone} maxLength={ZONE_MAX} error={err("zone")} />
          <div className={styles.group}>
            <span className={styles.label}>{t("welcome.weddings")}</span>
            <Segmented fit mode="radio" label={t("welcome.weddings")} options={WEDDINGS_PER_YEAR.map((w) => ({ value: w, label: w }))} value={weddings as never} onChange={setWeddings} />
          </div>
        </>
      )}
      <Field name="person" label={t("studio.person")} hint={t("studio.personHint")} defaultValue={initial.person} maxLength={80} autoComplete="name" />
      {error && !["studioName", "email", "zone"].includes(error) && (
        <p role="alert" className={styles.error}>
          {t(`errors.${error}`)}
        </p>
      )}
      <Button type="submit" loading={pending} block>
        {submit}
      </Button>
    </form>
  );
}
