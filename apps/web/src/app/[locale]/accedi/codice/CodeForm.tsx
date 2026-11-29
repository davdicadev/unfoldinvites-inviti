"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { FormError } from "@/components/FormError";
import { Link } from "@/i18n/navigation";
import { resendCode, verifyCode } from "@/lib/auth/actions";
import type { FormState } from "@/lib/auth/state";

export function CodeForm({ next }: { next: string }) {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState<FormState, FormData>(verifyCode, undefined);
  const [resent, resend, resending] = useActionState<FormState, FormData>(resendCode, undefined);
  const error = state?.error ? t(`errors.${state.error}`) : resent?.error ? t(`errors.${resent.error}`) : null;

  return (
    <>
      <form action={action} className="form" noValidate>
        <input type="hidden" name="next" value={next} />
        <label className="label">
          {t("code.label")}
          <input
            className="input input-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={7}
            required
            autoFocus
            aria-invalid={state?.error === "wrongCode" || state?.error === "invalidCode" || undefined}
            aria-describedby={error ? "code-error" : undefined}
          />
        </label>
        <FormError id="code-error" message={error} />
        {resent?.info ? <p role="status" className="notice">{t("code.resent")}</p> : null}
        <button type="submit" className="pill pill-block" disabled={pending}>
          {pending ? t("code.checking") : t("code.submit")}
        </button>
      </form>
      <div className="row-between">
        <Link href="/accedi" className="link-serif">{t("code.changeEmail")}</Link>
        <form action={resend}>
          <button type="submit" className="link-serif" disabled={resending}>{t("code.resend")}</button>
        </form>
      </div>
    </>
  );
}
