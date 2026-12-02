"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { MAX_VIDEO_BYTES } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EXT: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

/** Indirizzo firmato per caricare il video dal browser, nella cartella dell'utente. */
export async function videoUploadUrl(invitationId: string, type: string, size: number): Promise<{ path: string; url: string } | null> {
  const user = await getCurrentUser();
  if (!user || !UUID.test(invitationId) || !EXT[type] || size <= 0 || size > MAX_VIDEO_BYTES) return null;
  const supabase = await createClient();
  const { data: inv } = await supabase.from("invitations").select("id").eq("id", invitationId).eq("owner_id", user.id).eq("status", "published").maybeSingle();
  if (!inv) return null;
  const path = `${user.id}/${randomUUID()}.${EXT[type]}`;
  const { data, error } = await supabase.storage.from("review-videos").createSignedUploadUrl(path);
  if (error || !data) return null;
  return { path, url: data.signedUrl };
}

const schema = z.object({
  invitationId: z.string().regex(UUID),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().max(1500),
  displayName: z.string().trim().min(3).max(120),
  videoPath: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(mp4|mov|webm)$/).nullable(),
});

export type ReviewInput = z.infer<typeof schema>;

/** La recensione della coppia: testo e/o video, in attesa dell'approvazione dello staff. */
export async function submitReview(input: ReviewInput): Promise<"ok" | "invalid" | "exists" | "error"> {
  const user = await getCurrentUser();
  const p = schema.safeParse(input);
  if (!user || !p.success) return "invalid";
  const d = p.data;
  if (!d.body && !d.videoPath) return "invalid";
  if (d.videoPath && !d.videoPath.startsWith(`${user.id}/`)) return "invalid";
  const supabase = await createClient();
  if (d.videoPath) {
    const [folder, file] = d.videoPath.split("/");
    const { data: files } = await supabase.storage.from("review-videos").list(folder, { search: file });
    if (!files?.some((f) => f.name === file)) return "invalid";
  }
  const { error } = await supabase.from("reviews").insert({
    invitation_id: d.invitationId,
    kind: d.videoPath ? "video" : "text",
    body: d.body || null,
    video_path: d.videoPath,
    rating: d.rating,
    display_name: d.displayName,
  });
  if (error) return error.code === "23505" ? "exists" : "error";
  revalidatePath("/area");
  return "ok";
}
