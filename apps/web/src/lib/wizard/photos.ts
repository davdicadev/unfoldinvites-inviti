"use server";

import { randomUUID } from "node:crypto";
import sharp, { type OutputInfo } from "sharp";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { loadInvitation, UUID } from "./server";

const PHOTO_BUCKET = "invitation-photos";
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_SIDE = 2000;
// Formati accettati: li riconosciamo dal contenuto del file, non dal nome o dal tipo dichiarato.
const ALLOWED = new Set(["jpeg", "png", "webp", "heif"]);

export type UploadResult =
  | { ok: true; src: string; width: number; height: number }
  | { ok: false; error: "tooBig" | "badType" | "failed" };

/**
 * Carica una foto per un invito:
 * 1. controlla proprietario, dimensione e formato reale;
 * 2. ricodifica in WebP (max 2000 px), applicando la rotazione e togliendo EXIF, GPS e profili;
 * 3. la salva nello storage privato, in <utente>/<invito>/.
 */
export async function uploadPhoto(invitationId: string, formData: FormData): Promise<UploadResult> {
  const user = await getCurrentUser();
  if (!user || !UUID.test(invitationId)) return { ok: false, error: "failed" };
  const inv = await loadInvitation(invitationId);
  if (!inv) return { ok: false, error: "failed" };

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "failed" };
  if (file.size > MAX_BYTES) return { ok: false, error: "tooBig" };
  const input = Buffer.from(await file.arrayBuffer());

  let output: { data: Buffer; info: OutputInfo };
  try {
    const meta = await sharp(input, { limitInputPixels: 80_000_000 }).metadata();
    if (!meta.format || !ALLOWED.has(meta.format)) return { ok: false, error: "badType" };
    output = await sharp(input, { limitInputPixels: 80_000_000 })
      .rotate() // applica l'orientamento EXIF prima di toglierlo
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, effort: 4 }) // sharp non copia i metadati se non richiesto
      .toBuffer({ resolveWithObject: true });
  } catch {
    return { ok: false, error: "badType" };
  }

  const path = `${user.id}/${inv.id}/${randomUUID()}.webp`;
  const supabase = await createClient();
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, output.data, { contentType: "image/webp", upsert: false });
  if (error) return { ok: false, error: "failed" };
  return { ok: true, src: `upload://${path}`, width: output.info.width, height: output.info.height };
}

/** Cancella una foto caricata, solo se appartiene all'utente collegato. */
export async function deletePhoto(src: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || !src.startsWith("upload://")) return false;
  const path = src.slice("upload://".length);
  if (!path.startsWith(`${user.id}/`) || path.includes("..")) return false;
  const supabase = await createClient();
  const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([path]);
  return !error;
}
