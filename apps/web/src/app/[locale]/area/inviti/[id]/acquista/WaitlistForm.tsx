"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { recordPurchaseClick } from "@/lib/publish/actions";

export function WaitlistForm({ id }: { id: string }) {
  const t = useTranslations("waitlist");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="form">
      {done ? <p role="status" className="notice">{t("notified")}</p> : (
        <button type="button" className="pill pill-block" disabled={pending}
          onClick={() => start(async () => setDone(await recordPurchaseClick(id, true)))}>{t("notify")}</button>
      )}
      <p className="notice">{t("draftSaved")}</p>
      <Link href={`/area/inviti/${id}/modifica/giorni`} className="link-serif">{t("back")}</Link>
    </div>
  );
}
