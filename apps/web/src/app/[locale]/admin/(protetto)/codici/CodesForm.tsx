"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { FormError } from "@/components/FormError";
import { createGiftCodes, type CreateCodesState } from "./actions";

export function CodesForm() {
  const t = useTranslations("giftCodes");
  const [state, action, pending] = useActionState<CreateCodesState, FormData>(createGiftCodes, undefined);
  const [count, setCount] = useState(10);
  return (
    <form action={action} className="panel panel--sage">
      <h2 className="step__h2">{t("newTitle")}</h2>
      <label className="label">{t("product")}
        <select name="product" className="input" defaultValue="invitation">
          {(["invitation", "save_the_date", "save_the_date_popup"] as const).map((p) => <option key={p} value={p}>{t(`products.${p}`)}</option>)}
        </select>
      </label>
      <div className="grid-2">
        <label className="label">{t("count")}
          <input name="count" type="number" min={1} max={200} className="input" value={count} onChange={(e) => setCount(Number(e.target.value))} />
        </label>
        <label className="label">{t("expires")}<input name="expires" type="date" className="input" /></label>
      </div>
      <label className="label">{t("note")}<input name="note" className="input" maxLength={200} /></label>
      <button type="submit" className="pill pill-block" disabled={pending || count < 1 || count > 200}>{t("generate", { count })}</button>
      <p className="small">{t("single")}</p>
      <FormError id="codes-error" message={state?.error ? t("error") : null} />
      {state?.codes?.length ? (
        <div role="status">
          <p className="small">{t("generated", { count: state.codes.length })}</p>
          <pre className="new-codes" data-testid="new-codes">{state.codes.join("\n")}</pre>
        </div>
      ) : null}
    </form>
  );
}
