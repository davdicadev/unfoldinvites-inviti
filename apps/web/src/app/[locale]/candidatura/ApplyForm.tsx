"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { FormError } from "@/components/FormError";
import { Turnstile } from "@/components/Turnstile";
import { apply, type ApplyState } from "./actions";

export function ApplyForm({ siteKey, templates, minDate }: { siteKey?: string; templates: { id: string; name: string }[]; minDate: string }) {
  const t = useTranslations("apply");
  const [state, action, pending] = useActionState<ApplyState, FormData>(apply, undefined);
  if (state?.ok) {
    return (
      <div className="panel panel--sage" role="status" data-testid="apply-done">
        <h2 className="step__h2">{t("doneTitle")}</h2>
        <p className="text">{t("doneText")}</p>
      </div>
    );
  }
  const err = state?.error;
  const v = state?.values ?? {};
  return (
    <form action={action} className="form" noValidate>
      <label className="label">{t("names")}
        <input className="input" name="names" defaultValue={v.names} required minLength={3} maxLength={120} placeholder={t("namesPlaceholder")} autoComplete="off"
          aria-invalid={err === "names" || undefined} />
      </label>
      <label className="label">{t("email")}
        <input className="input" type="email" name="email" defaultValue={v.email} required maxLength={254} autoComplete="email" inputMode="email"
          aria-invalid={err === "email" || undefined} />
      </label>
      <fieldset className="label plain">
        <legend>{t("optional")}</legend>
        <div className="grid-2">
          <label className="label">{t("date")}<input className="input" type="date" name="eventDate" defaultValue={v.eventDate} min={minDate} aria-invalid={err === "date" || undefined} /></label>
          <label className="label">{t("guests")}<input className="input" type="number" name="guests" defaultValue={v.guests} min={1} max={2000} inputMode="numeric" /></label>
        </div>
        <label className="label">{t("location")}<input className="input" name="location" defaultValue={v.location} maxLength={120} placeholder={t("locationPlaceholder")} /></label>
        <label className="label">{t("template")}
          <select className="input" name="template" key={v.template} defaultValue={v.template ?? ""}>
            <option value="">{t("templateAny")}</option>
            {templates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
        <label className="label">{t("message")}<textarea className="input" name="message" defaultValue={v.message} rows={4} maxLength={2000} placeholder={t("messagePlaceholder")} /></label>
      </fieldset>
      <label className="check"><input type="checkbox" name="consent" required aria-invalid={err === "consent" || undefined} /> <span>{t("consent")}</span></label>
      <Turnstile siteKey={siteKey} />
      <FormError id="apply-error" message={err ? t(`errors.${err}`) : null} />
      <button type="submit" className="pill pill-block" disabled={pending}>{pending ? t("sending") : t("submit")}</button>
    </form>
  );
}
