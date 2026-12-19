import "server-only";
import type { InvitationContent } from "@unfold/templates";
import { createClient } from "@/lib/supabase/server";
import { supabaseEnv } from "@/lib/supabase/env";

// Nei contenuti un brano della libreria è "library://<file>": l'URL vero lo decide la
// piattaforma (in anteprima l'archivio pubblico "music", alla pubblicazione la copia su R2).
export const LIBRARY = "library://";
export const MUSIC_BUCKET = "music";

export type Track = { id: string; title: string; mood: string | null; duration: number | null; isBasic: boolean; filePath: string; url: string };

export function libraryUrl(filePath: string): string {
  return `${supabaseEnv().url}/storage/v1/object/public/${MUSIC_BUCKET}/${encodeURIComponent(filePath)}`;
}

/** Brani pubblicati, nell'ordine scelto dall'admin (la RLS mostra solo quelli pubblicati). */
export async function musicLibrary(): Promise<Track[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("music_tracks")
    .select("id, title, mood, duration_seconds, is_basic, file_path")
    .eq("is_published", true)
    .order("sort_order");
  return (data ?? []).map((t) => ({ id: t.id, title: t.title, mood: t.mood, duration: t.duration_seconds, isBasic: t.is_basic, filePath: t.file_path, url: libraryUrl(t.file_path) }));
}

/** Contenuti con i brani della libreria trasformati in URL ascoltabili. */
export function resolveLibraryMusic(content: InvitationContent): InvitationContent {
  const m = content.music as { src?: string } | null | undefined;
  if (!m?.src?.startsWith(LIBRARY)) return content;
  return { ...content, music: { ...m, src: libraryUrl(m.src.slice(LIBRARY.length)) } } as InvitationContent;
}
