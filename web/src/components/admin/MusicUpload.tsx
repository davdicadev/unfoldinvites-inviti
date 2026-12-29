"use client";

import { ActionForm } from "./ActionButton";
import { addTrack, type AdminResult } from "@/lib/admin/actions";
import { createClient } from "@/lib/supabase/client";
import styles from "./Panel.module.css";

const MAX = 15 * 1024 * 1024;

/** Durata letta decodificando il file: verifica anche che sia davvero audio. */
async function duration(file: File): Promise<number> {
  const ctx = new OfflineAudioContext(1, 1, 44100);
  return (await ctx.decodeAudioData(await file.arrayBuffer())).duration;
}

/** Il file va dal browser all'archivio con la sessione dell'admin (lo decide la RLS). */
async function upload(form: FormData): Promise<AdminResult> {
  const file = form.get("file") as File;
  const title = String(form.get("title") ?? "").trim();
  if (!file?.size || file.size > MAX || !/\.mp3$/i.test(file.name)) return { ok: false, message: "Serve un MP3 fino a 15 MB." };
  if (!title) return { ok: false, message: "Scrivete il titolo." };
  if (!form.get("rights")) return { ok: false, message: "Servono i diritti verificati." };
  const seconds = await duration(file).catch(() => 0);
  if (!seconds) return { ok: false, message: "Il file non si legge come audio." };
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "brano";
  const name = `${slug}-${crypto.randomUUID().slice(0, 6)}.mp3`;
  const { error } = await createClient().storage.from("music").upload(name, file, { contentType: "audio/mpeg", cacheControl: "31536000" });
  if (error) return { ok: false, message: "Caricamento non riuscito." };
  return addTrack({ file: name, title, mood: String(form.get("mood") ?? ""), seconds, basic: !!form.get("basic"), rights: true });
}

export function MusicUpload() {
  return (
    <ActionForm action={upload} submit="Carica brano">
      <label>
        File MP3
        <input type="file" name="file" accept="audio/mpeg,.mp3" required />
      </label>
      <label>
        Titolo
        <input name="title" maxLength={120} required />
      </label>
      <label>
        Atmosfera
        <input name="mood" maxLength={60} placeholder="romantico" />
      </label>
      <label className={styles.check}>
        <input type="checkbox" name="basic" /> Disponibile anche con Essential
      </label>
      <label className={styles.check}>
        <input type="checkbox" name="rights" required /> Ho verificato i diritti commerciali del brano
      </label>
    </ActionForm>
  );
}
