"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { FormError } from "@/components/FormError";
import { Icon } from "@/components/Icon";
import { Turnstile } from "@/components/Turnstile";
import { requestCode } from "@/lib/auth/actions";
import type { FormState } from "@/lib/auth/state";

export function EmailForm({ next, siteKey }: { next: string; siteKey?: string }) {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState<FormState, FormData>(requestCode, undefined);
  const error = state?.error ? t(`errors.${state.error}`) : null;

  return (
    <form action={action} className="form" noValidate>
      <input type="hidden" name="next" value={next} />
      <label className="label">
        {t("email.label")}
        <input
          className="input"
          type="email"
          name="email"
          defaultValue={state?.email}
          autoComplete="email"
          inputMode="email"
          required
          aria-invalid={state?.error === "invalidEmail" || undefined}
          aria-describedby={error ? "email-error" : undefined}
        />
      </label>
      <FormError id="email-error" message={error} />
      <Turnstile siteKey={siteKey} />
      <button type="submit" className="pill pill-block" disabled={pending}>
        {pending ? t("email.sending") : t("email.submit")}
        <Icon name="arrow" size={18} />
      </button>
    </form>
  );
}
