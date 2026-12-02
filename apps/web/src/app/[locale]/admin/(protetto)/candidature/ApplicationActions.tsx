"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { approveApplication, rejectApplication, resendCodes } from "./actions";

export function ApplicationActions({ id, status, emailSent }: { id: string; status: "new" | "approved" | "rejected"; emailSent: boolean }) {
  const t = useTranslations("applications");
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  // Dopo l'azione la candidatura resta aperta (con il suo id nell'indirizzo), anche se cambia stato.
  const run = (fn: () => Promise<void>) => start(async () => {
    setMessage(null);
    await fn();
    const q = new URLSearchParams(window.location.search);
    q.set("id", id);
    router.replace(`${pathname}?${q.toString()}`);
    router.refresh();
  });
  const approve = () => run(async () => {
    const r = await approveApplication(id);
    if (!r.ok) setMessage({ text: t(`errors.${r.reason}`), error: true });
    else setMessage(r.emailSent ? { text: t("approved") } : { text: t("approvedNoEmail"), error: true });
  });
  const reject = () => run(async () => {
    setMessage((await rejectApplication(id)) ? { text: t("rejected") } : { text: t("errors.error"), error: true });
  });
  const resend = () => run(async () => {
    setMessage((await resendCodes(id)) ? { text: t("resent") } : { text: t("errors.email"), error: true });
  });

  return (
    <>
      <div className="detail-actions">
        {status === "new" ? (
          <>
            <button type="button" className="pill" disabled={pending} onClick={approve}>{t("approve")}</button>
            <button type="button" className="pill pill-outline" disabled={pending} onClick={reject}>{t("reject")}</button>
          </>
        ) : null}
        {status === "approved" ? (
          <button type="button" className="pill pill-outline" disabled={pending} onClick={resend}>{emailSent ? t("resend") : t("sendAgain")}</button>
        ) : null}
      </div>
      <p className={message?.error ? "error" : "small"} role="status" aria-live="polite">{message?.text ?? ""}</p>
    </>
  );
}
