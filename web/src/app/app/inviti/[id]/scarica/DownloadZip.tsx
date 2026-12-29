"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { saveBlob } from "@/lib/client/download";
import { zip } from "@/lib/client/zip";
import type { OfflinePlan } from "@/lib/publish/offline";
import styles from "../privacy/page.module.css";

/** Scarica i file uno per uno e compone lo ZIP qui, senza pesare sul server. */
export function DownloadZip({ id }: { id: string }) {
  const t = useTranslations("offline");
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<"done" | "failed" | null>(null);

  const download = async () => {
    setMessage(null);
    setProgress(0);
    try {
      const get = async (url: string) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${res.status} ${url}`);
        return res;
      };
      const plan = (await (await get(`/api/inviti/${id}/offline`)).json()) as OfflinePlan;
      const enc = new TextEncoder();
      const out = [{ path: t("readmeName"), data: enc.encode(t("readme")) }, ...plan.pages.map((p) => ({ path: p.path, data: enc.encode(p.html) }))];
      for (let i = 0; i < plan.files.length; i += 6) {
        out.push(...(await Promise.all(plan.files.slice(i, i + 6).map(async (f) => ({ path: f.path, data: new Uint8Array(await (await get(f.url)).arrayBuffer()) })))));
        setProgress(Math.min(100, Math.round(((i + 6) / plan.files.length) * 100)));
      }
      saveBlob(zip(out), `${plan.name}.zip`);
      setMessage("done");
    } catch (e) {
      console.error("ZIP non creato", e);
      setMessage("failed");
    }
    setProgress(null);
  };

  return (
    <>
      <Button block loading={progress !== null} onClick={download}>
        {progress === null ? t("cta") : t("progress", { n: progress })}
      </Button>
      <p role="status" className={styles.text}>
        {message && t(message)}
      </p>
    </>
  );
}
