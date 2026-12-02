"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { setInvitationSuspended } from "../actions";

export function SuspendForm({ id, suspended }: { id: string; suspended: boolean }) {
  const t = useTranslations("adminInvitations");
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const run = (next: boolean) => start(async () => {
    setError(false);
    const ok = await setInvitationSuspended(id, next, reason);
    if (!ok) setError(true);
    else { setConfirming(false); router.refresh(); }
  });

  if (suspended) {
    return (
      <div className="detail-actions">
        <button type="button" className="pill" disabled={pending} onClick={() => run(false)}>{t("restore")}</button>
        {error ? <p className="error" role="alert">{t("actionError")}</p> : null}
      </div>
    );
  }
  return confirming ? (
    <div className="form">
      <label className="label">{t("reason")}
        <input className="input" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder={t("reasonPlaceholder")} />
      </label>
      <div className="detail-actions">
        <button type="button" className="pill pill-danger" disabled={pending} onClick={() => run(true)}>{t("confirmSuspend")}</button>
        <button type="button" className="link-serif" onClick={() => setConfirming(false)}>{t("cancel")}</button>
      </div>
      {error ? <p className="error" role="alert">{t("actionError")}</p> : null}
    </div>
  ) : (
    <div className="detail-actions"><button type="button" className="pill pill-outline" onClick={() => setConfirming(true)}>{t("suspend")}</button></div>
  );
}
