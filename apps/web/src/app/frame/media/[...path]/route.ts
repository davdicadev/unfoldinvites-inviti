import { createClient } from "@/lib/supabase/server";

const SEGMENT = /^[0-9a-f-]{36}$|^[0-9a-f-]{36}\.webp$/i;

/** Foto caricate dagli sposi: le scarica l'utente stesso, quindi la RLS dello storage decide chi le vede. */
export async function GET(_req: Request, { params }: RouteContext<"/frame/media/[...path]">) {
  const { path } = await params;
  if (path.length !== 3 || !path.every((p) => SEGMENT.test(p)) || !path[2].endsWith(".webp")) {
    return new Response("Non trovata", { status: 404 });
  }
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("invitation-photos").download(path.join("/"));
  if (error || !data) return new Response("Non trovata", { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Robots-Tag": "noindex",
    },
  });
}
