"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { updateReview } from "./actions";

export function ReviewActions({ id, status, featured }: { id: string; status: "pending" | "approved" | "hidden"; featured: boolean }) {
  const t = useTranslations("adminReviews");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  const run = (a: "approve" | "hide" | "feature" | "unfeature") => start(async () => {
    setError(false);
    if (!(await updateReview(id, a))) setError(true);
    router.refresh();
  });
  return (
    <>
      <div className="detail-actions">
        {status !== "approved" ? <button type="button" className="pill pill-sm" disabled={pending} onClick={() => run("approve")}>{t("approve")}</button> : null}
        {status !== "hidden" ? <button type="button" className="pill pill-sm pill-outline" disabled={pending} onClick={() => run("hide")}>{t("hide")}</button> : null}
        {status === "approved" ? (
          <button type="button" className="pill pill-sm pill-outline" disabled={pending} aria-pressed={featured} onClick={() => run(featured ? "unfeature" : "feature")}>
            {featured ? t("unfeature") : t("feature")}
          </button>
        ) : null}
      </div>
      {error ? <p className="error" role="alert">{t("error")}</p> : null}
    </>
  );
}
