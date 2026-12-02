"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { FormError } from "@/components/FormError";
import { MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS as MAX_SECONDS } from "@/lib/reviews";
import { submitReview, videoUploadUrl } from "./actions";

function videoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(v.duration); };
    v.onerror = () => { URL.revokeObjectURL(url); reject(new Error("video")); };
    v.src = url;
  });
}

export function ReviewForm({ invitationId, defaultName }: { invitationId: string; defaultName: string }) {
  const t = useTranslations("review");
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [state, setState] = useState<"idle" | "uploading" | "saving">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    const body = String(data.get("body") ?? "").trim();
    const displayName = String(data.get("displayName") ?? "").trim();
    const file = data.get("video") as File | null;
    const video = file && file.size ? file : null;
    if (!body && !video) return setError(t("errors.empty"));
    if (displayName.length < 3) return setError(t("errors.name"));
    let videoPath: string | null = null;
    if (video) {
      if (!["video/mp4", "video/quicktime", "video/webm"].includes(video.type)) return setError(t("errors.type"));
      if (video.size > MAX_VIDEO_BYTES) return setError(t("errors.size"));
      const secs = await videoDuration(video).catch(() => NaN);
      if (Number.isFinite(secs) && secs > MAX_SECONDS + 1) return setError(t("errors.long"));
      setState("uploading");
      const target = await videoUploadUrl(invitationId, video.type, video.size);
      const put = target ? await fetch(target.url, { method: "PUT", body: video, headers: { "Content-Type": video.type, "x-upsert": "false" } }).catch(() => null) : null;
      if (!target || !put?.ok) { setState("idle"); return setError(t("errors.upload")); }
      videoPath = target.path;
    }
    setState("saving");
    const r = await submitReview({ invitationId, rating, body, displayName, videoPath });
    setState("idle");
    if (r === "ok" || r === "exists") router.refresh();
    else setError(t(`errors.${r}`));
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <fieldset className="label plain">
        <legend>{t("rating")}</legend>
        <div className="stars-input" role="radiogroup" aria-label={t("rating")}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={t("stars", { n })}
              className={`star-btn${n <= rating ? " is-on" : ""}`} onClick={() => setRating(n)}>★</button>
          ))}
        </div>
      </fieldset>
      <label className="label">{t("body")}<textarea className="input" name="body" rows={5} maxLength={1500} placeholder={t("bodyPlaceholder")} /></label>
      <label className="label">{t("video")}<input className="input" type="file" name="video" accept="video/mp4,video/quicktime,video/webm" /></label>
      <p className="small">{t("videoHint")}</p>
      <label className="label">{t("displayName")}<input className="input" name="displayName" defaultValue={defaultName} maxLength={120} /></label>
      <p className="small">{t("displayNameHint")}</p>
      <FormError id="review-error" message={error} />
      <button type="submit" className="pill pill-block" disabled={state !== "idle"}>
        {state === "uploading" ? t("uploading") : state === "saving" ? t("saving") : t("submit")}
      </button>
    </form>
  );
}
