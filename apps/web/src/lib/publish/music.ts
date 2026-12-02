import "server-only";
import type { InvitationContent } from "@unfold/templates";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIBRARY_FILE = /^[a-z0-9][a-z0-9._-]{0,80}\.mp3$/;
const TEMPLATE_AUDIO = /^assets\/audio\/[a-z0-9-]+\.mp3$/;

export type ResolvedMusic =
  | { kind: "none" }
  | { kind: "template" }
  | { kind: "library"; file: string; download: () => Promise<Uint8Array> };

/**
 * Il brano dell'invito, ricavato SOLO dall'id del brano nella libreria (mai da un indirizzo
 * scritto nei contenuti: i contenuti si possono modificare anche fuori dal wizard).
 * Il file si scarica dallo storage di Supabase, con i permessi dell'utente.
 */
export async function resolveMusic(content: InvitationContent): Promise<ResolvedMusic> {
  const music = content.music as { trackId?: unknown; src?: unknown } | null | undefined;
  if (!music) return { kind: "none" };
  if (typeof music.src === "string" && TEMPLATE_AUDIO.test(music.src)) return { kind: "template" };
  if (typeof music.trackId !== "string" || !UUID.test(music.trackId)) return { kind: "none" };
  const supabase = await createClient();
  const { data: track } = await supabase.from("music_tracks").select("storage_path, min_tier, is_active").eq("id", music.trackId).maybeSingle();
  if (!track || !track.is_active || !LIBRARY_FILE.test(track.storage_path)) return { kind: "none" };
  // Con Essential solo i brani base (il Save the Date non ha livelli: tutta la libreria).
  if (track.min_tier === "complete" && content.tier === "essential") return { kind: "none" };
  return {
    kind: "library",
    file: track.storage_path,
    download: async () => {
      const { data, error } = await supabase.storage.from("music").download(track.storage_path);
      if (error || !data) throw new Error("Brano non disponibile");
      return new Uint8Array(await data.arrayBuffer());
    },
  };
}
