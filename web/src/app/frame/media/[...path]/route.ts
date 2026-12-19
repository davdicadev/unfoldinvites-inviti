import type { NextRequest } from "next/server";
import { PHOTO_BUCKET } from "@/lib/editor/media-check";
import { createClient } from "@/lib/supabase/server";

const PATH = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;

const notFound = () => new Response("Foto non trovata", { status: 404, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

/**
 * Foto caricate dagli sposi, per editor e anteprima. Lo storage è privato: la foto passa
 * da qui con la sessione dell'utente, e la RLS decide chi può vederla.
 * (Gli inviti pubblicati avranno le loro copie su R2, senza passare da qui.)
 */
export async function GET(_request: NextRequest, { params }: RouteContext<"/frame/media/[...path]">) {
  const path = (await params).path.join("/");
  if (!PATH.test(path)) return notFound();
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return notFound();
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).download(path);
  if (error || !data) return notFound();
  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      // Il nome è un uuid: il contenuto non cambia mai. Solo nella cache del browser.
      "Cache-Control": "private, max-age=86400, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
