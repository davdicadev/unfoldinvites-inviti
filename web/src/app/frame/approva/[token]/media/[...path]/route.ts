import type { NextRequest } from "next/server";
import { PHOTO_BUCKET } from "@/lib/editor/media-check";
import { REVIEW_TOKEN } from "@/lib/pro/review-link";
import { reviewClient } from "@/lib/supabase/review";

const PATH = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;

const notFound = () => new Response("Foto non trovata", { status: 404, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

/**
 * Foto dell'invito da approvare: lo storage è privato e la RLS le apre solo a chi manda il codice
 * del link, e solo per quell'invito.
 */
export async function GET(_request: NextRequest, { params }: RouteContext<"/frame/approva/[token]/media/[...path]">) {
  const { token, path: parts } = await params;
  const path = parts.join("/");
  if (!PATH.test(path) || !REVIEW_TOKEN.test(token)) return notFound();
  const supabase = reviewClient(token);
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
