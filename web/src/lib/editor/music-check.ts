import "server-only";
import type { InvitationContent } from "@unfold/templates";
import type { createClient } from "@/lib/supabase/server";
import { LIBRARY } from "./music";
import { UUID } from "./steps";

/**
 * Musica dell'invito: titolo e file si prendono dalla libreria, mai dal browser. Essential: solo
 * brani base. Si controlla al salvataggio e di nuovo alla pubblicazione.
 */
export async function checkedMusic(
  supabase: Awaited<ReturnType<typeof createClient>>,
  content: InvitationContent,
  tier: "essential" | "complete" | undefined,
): Promise<{ content: InvitationContent } | { problem: string }> {
  const music = content.music as { trackId?: unknown; src?: unknown } | null | undefined;
  if (!music) return { content };
  if (typeof music.trackId === "string" && UUID.test(music.trackId)) {
    const { data: track } = await supabase.from("music_tracks").select("title, file_path, is_basic").eq("id", music.trackId).eq("is_published", true).maybeSingle();
    if (!track) return { problem: "Brano non disponibile" };
    if (tier === "essential" && !track.is_basic) return { problem: "Brano incluso in Complete" };
    return { content: { ...content, music: { trackId: music.trackId, src: `${LIBRARY}${track.file_path}`, title: track.title } } as InvitationContent };
  }
  // Altrimenti solo il brano di prova del template.
  return typeof music.src === "string" && music.src.startsWith("assets/") ? { content } : { problem: "Brano non disponibile" };
}
