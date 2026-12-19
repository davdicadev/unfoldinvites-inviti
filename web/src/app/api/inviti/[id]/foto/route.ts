import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { PHOTO_BUCKET } from "@/lib/editor/media-check";
import { UUID } from "@/lib/editor/steps";
import { encodePhoto, MAX_UPLOAD_BYTES, PhotoError } from "@/lib/media/encode";
import { isSameOrigin } from "@/lib/security/same-origin";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** Foto per invito e per utente: un tetto contro gli abusi (lo schema ne usa al massimo una ventina). */
const MAX_PHOTOS_PER_INVITATION = 60;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Carica una foto nel passo Foto. Il file viene ricodificato qui (WebP, senza EXIF/GPS)
 * e salvato nello storage privato con la sessione dell'utente: i permessi li decide la RLS.
 * Risponde con il riferimento da mettere nei contenuti (upload://…), non lo salva da solo.
 */
export async function POST(request: NextRequest, { params }: RouteContext<"/api/inviti/[id]/foto">) {
  if (!isSameOrigin(request.headers)) return fail("origin", 403);
  const { id } = await params;
  if (!UUID.test(id)) return fail("not_found", 404);

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return fail("auth", 401);

  const { data: inv } = await supabase.from("invitations").select("id, status").eq("id", id).maybeSingle();
  if (!inv) return fail("not_found", 404);
  if (inv.status === "archived") return fail("not_found", 404);

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 64 * 1024) return fail("too_big", 413);

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return fail("format", 400);
  }
  if (!(file instanceof File) || file.size === 0) return fail("format", 400);
  if (file.size > MAX_UPLOAD_BYTES) return fail("too_big", 413);

  const folder = `${userId}/${id}`;
  const { data: existing } = await supabase.storage.from(PHOTO_BUCKET).list(folder, { limit: MAX_PHOTOS_PER_INVITATION + 1 });
  if ((existing?.length ?? 0) >= MAX_PHOTOS_PER_INVITATION) return fail("limit", 429);

  let photo;
  try {
    photo = await encodePhoto(Buffer.from(await file.arrayBuffer()));
  } catch (e) {
    if (e instanceof PhotoError) return fail(e.code, e.code === "too_big" ? 413 : 415);
    throw e;
  }

  const path = `${folder}/${randomUUID()}.webp`;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, photo.data, { contentType: "image/webp", upsert: false, cacheControl: "31536000" });
  if (error) {
    console.error("[foto] caricamento non riuscito", error.message);
    return fail("storage", 500);
  }
  return NextResponse.json({ src: `upload://${path}`, width: photo.width, height: photo.height }, { headers: { "Cache-Control": "no-store" } });
}
