"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { FormError } from "@/components/FormError";
import { createInvitation, type StartState } from "@/lib/wizard/actions";

export function StartForm({ template, minDate, product }: { template: string; minDate: string; product: string }) {
  // Il Save the Date ha un giorno solo e nessuna versione da scegliere.
  const isInvitation = product === "invitation";
  const t = useTranslations("start");
  const [state, action, pending] = useActionState<StartState, FormData>(createInvitation, undefined);
  const [days, setDays] = useState(1);
  const [tier, setTier] = useState<"essential" | "complete">("complete");
  return (
    <form action={action} className="form" noValidate>
      <input type="hidden" name="template" value={template} />
      <input type="hidden" name="dayCount" value={days} />
      {isInvitation ? <input type="hidden" name="tier" value={tier} /> : null}
      <div className="grid-2">
        <label className="label">{t("partner1")}<input className="input" name="partner1" defaultValue={state?.values?.partner1} required maxLength={24} autoComplete="given-name" /></label>
        <label className="label">{t("partner2")}<input className="input" name="partner2" defaultValue={state?.values?.partner2} required maxLength={24} /></label>
      </div>
      <label className="label">{isInvitation ? t("mainDate") : t("weddingDate")}<input className="input" type="date" name="mainDate" defaultValue={state?.values?.mainDate} required min={minDate} /></label>
      {isInvitation ? (<>
      <div className="label">
        <span id="days">{t("dayCount")}</span>
        <div role="radiogroup" aria-labelledby="days" className="segs">
          {[1, 2, 3].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={days === n} className="seg" onClick={() => setDays(n)}>{t("days", { count: n })}</button>
          ))}
        </div>
      </div>
      <div className="label">
        <span id="tier">{t("tier")}</span>
        <div role="radiogroup" aria-labelledby="tier" className="segs">
          <button type="button" role="radio" aria-checked={tier === "essential"} className="seg" onClick={() => setTier("essential")}>Essential</button>
          <button type="button" role="radio" aria-checked={tier === "complete"} className="seg" onClick={() => setTier("complete")}>Complete</button>
        </div>
        <span className="small">{t("tierHint")}</span>
      </div>
      </>) : null}
      <fieldset className="label plain">
        <legend>{t("languages")}</legend>
        <label className="check"><input type="checkbox" checked disabled /> Italiano</label>
        <label className="check"><input type="checkbox" name="english" disabled={isInvitation && tier === "essential"} /> <span lang="en">English</span></label>
        <span className="small">{isInvitation ? t("languagesHint") : t("languagesHintStd")}</span>
      </fieldset>
      <FormError id="start-error" message={state?.error ? t(`errors.${state.error}`) : null} />
      <button type="submit" className="pill pill-block" disabled={pending}>{pending ? t("creating") : t("submit")}</button>
    </form>
  );
}
