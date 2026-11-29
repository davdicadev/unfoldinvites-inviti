"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { FormError } from "@/components/FormError";
import { verifyTotp, type VerifyState } from "./actions";

export function VerifyForm({ factorId }: { factorId: string }) {
  const t = useTranslations("admin.verify");
  const tc = useTranslations("auth.errors");
  const [state, action, pending] = useActionState<VerifyState, FormData>(verifyTotp, undefined);
  const error = state?.error === "wrong" ? t("wrong") : state?.error ? tc("generic") : null;

  return (
    <form action={action} className="form" noValidate>
      <input type="hidden" name="factorId" value={factorId} />
      <label className="label">
        {t("label")}
        <input className="input input-code" name="code" inputMode="numeric" autoComplete="one-time-code"
          maxLength={7} required autoFocus aria-invalid={!!error || undefined}
          aria-describedby={error ? "totp-error" : undefined} />
      </label>
      <FormError id="totp-error" message={error} />
      <button type="submit" className="pill pill-dark pill-block" disabled={pending}>{t("submit")}</button>
    </form>
  );
}
