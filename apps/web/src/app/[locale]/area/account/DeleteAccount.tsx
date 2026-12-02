"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { FormError } from "@/components/FormError";
import { deleteAccount, type DeleteState } from "./actions";

export function DeleteAccount() {
  const t = useTranslations("account");
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, undefined);
  if (!open) return <button type="button" className="pill pill-outline" onClick={() => setOpen(true)}>{t("delete")}</button>;
  return (
    <form action={action} className="form panel-danger">
      <p className="text">{t("deleteWarning")}</p>
      <label className="label">{t("confirmLabel")}
        <input className="input" name="confirm" autoComplete="off" autoCapitalize="characters" required aria-invalid={state?.error === "confirm" || undefined} />
      </label>
      <FormError id="delete-error" message={state?.error ? t(`errors.${state.error}`) : null} />
      <div className="row">
        <button type="submit" className="pill pill-danger" disabled={pending}>{pending ? t("deleting") : t("confirmDelete")}</button>
        <button type="button" className="link-serif" onClick={() => setOpen(false)}>{t("cancel")}</button>
      </div>
    </form>
  );
}
