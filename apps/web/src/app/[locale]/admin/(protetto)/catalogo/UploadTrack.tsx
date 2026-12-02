"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { addTrack, musicUploadUrl } from "./actions";

const MAX = 20 * 1024 * 1024;

/** Durata del brano, letta dal browser. */
function durationOf(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = "metadata";
    audio.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(Math.round(audio.duration)); };
    audio.onerror = () => { URL.revokeObjectURL(url); reject(new Error("audio")); };
    audio.src = url;
  });
}

export function UploadTrack() {
  const t = useTranslations("adminCatalog");
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const file = data.get("file") as File | null;
    const title = String(data.get("title") ?? "").trim();
    const mood = String(data.get("mood") ?? "").trim();
    const minTier = data.get("minTier") === "essential" ? "essential" : "complete";
    setError("");
    if (!file || !file.size || file.type !== "audio/mpeg") return setError(t("errors.type"));
    if (file.size > MAX) return setError(t("errors.size"));
    if (!title || !mood) return setError(t("errors.fields"));
    setState("sending");
    try {
      const duration = await durationOf(file);
      if (duration < 10 || duration > 900) throw new Error("durata");
      const target = await musicUploadUrl(title);
      if (!target) throw new Error("url");
      const put = await fetch(target.url, { method: "PUT", body: file, headers: { "Content-Type": "audio/mpeg", "x-upsert": "false" } });
      if (!put.ok) throw new Error("upload");
      if (!(await addTrack({ path: target.path, title, mood, duration, minTier }))) throw new Error("db");
      setState("done");
      form.current?.reset();
      router.refresh();
    } catch {
      setState("error");
      setError(t("errors.upload"));
    }
  };

  return (
    <form ref={form} className="form admin-upload" onSubmit={submit} aria-labelledby="upload-title">
      <h3 id="upload-title" className="step__h2">{t("uploadTitle")}</h3>
      <label className="label">{t("file")}<input className="input" type="file" name="file" accept="audio/mpeg,.mp3" required /></label>
      <div className="grid-2">
        <label className="label">{t("trackTitle")}<input className="input" name="title" maxLength={80} required /></label>
        <label className="label">{t("mood")}<input className="input" name="mood" maxLength={40} required placeholder={t("moodPlaceholder")} /></label>
      </div>
      <label className="label">{t("minTier")}
        <select className="input" name="minTier" defaultValue="complete"><option value="complete">Complete</option><option value="essential">Essential ({t("essentialToo")})</option></select>
      </label>
      <p className="small">{t("uploadHint")}</p>
      {error ? <p className="error" role="alert">{error}</p> : null}
      <p className="small" role="status">{state === "done" ? t("uploaded") : ""}</p>
      <button type="submit" className="pill" disabled={state === "sending"}>{state === "sending" ? t("uploading") : t("upload")}</button>
    </form>
  );
}
