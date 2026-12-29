import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { encodePhoto, MAX_UPLOAD_BYTES, PhotoError } from "@/lib/media/encode";
import { studioSession } from "@/lib/pro/server";
import { isSameOrigin } from "@/lib/security/same-origin";

export const runtime = "nodejs";
const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** Logo dello studio: ricodificato qui come le foto (niente SVG, niente metadati), sfondo trasparente compreso. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers)) return fail("origin", 403);
  const s = await studioSession();
  if (!s?.owner) return fail("auth", 403);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 64 * 1024) return fail("too_big", 413);
  const file = await request.formData().then((f) => f.get("file")).catch(() => null);
  if (!(file instanceof File) || !file.size) return fail("format", 400);
  if (file.size > MAX_UPLOAD_BYTES) return fail("too_big", 413);
  let logo;
  try {
    logo = await encodePhoto(Buffer.from(await file.arrayBuffer()));
  } catch (e) {
    if (e instanceof PhotoError) return fail(e.code, e.code === "too_big" ? 413 : 415);
    throw e;
  }
  const bucket = s.supabase.storage.from("studio-logos");
  const path = `${s.studio.id}/${randomUUID()}.webp`;
  const { error } = await bucket.upload(path, logo.data, { contentType: "image/webp", cacheControl: "31536000" });
  if (error) {
    console.error("[logo] caricamento non riuscito", error.message);
    return fail("generic", 500);
  }
  const { error: save } = await s.supabase.from("studios").update({ logo_path: path }).eq("id", s.studio.id);
  // Il logo vecchio si toglie; gli inviti già online hanno la loro copia.
  await bucket.remove([save ? path : s.studio.logo_path].filter((p): p is string => !!p));
  if (save) return fail("generic", 500);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
