import "server-only";
import type { Brand, InvitationContent, TemplateDefinition } from "@unfold/templates";
import { PHOTO_BUCKET } from "@/lib/editor/media-check";
import { libraryUrl } from "@/lib/editor/music";
import { syncGuests } from "@/lib/guests/sync";
import { logoUrl } from "@/lib/invitations/context";
import { createClient } from "@/lib/supabase/server";
import { assetDir } from "@/lib/templates/assets";
import templateFiles from "../../../public/t/files.json";
import { writeCleanup } from "./expiry";
import { planPublication, type PublishedPointer } from "./build";
import { publishStore, readPublicFile, type PublishStore } from "./store";

const files: Record<string, string[]> = templateFiles;

const TYPES: Record<string, string> = {
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  json: "application/json",
  svg: "image/svg+xml",
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  woff2: "font/woff2",
  mp3: "audio/mpeg",
  ico: "image/x-icon",
  txt: "text/plain; charset=utf-8",
};
const typeOf = (key: string) => TYPES[key.slice(key.lastIndexOf(".") + 1).toLowerCase()] ?? "application/octet-stream";

/** I file del template, una volta per impronta: chi pubblica dopo li trova già lì. */
async function copyTemplate(store: PublishStore, t: TemplateDefinition, dir: string) {
  const prefix = `t/${t.id}/${dir}/`;
  const done = `${prefix}.complete`;
  if (await store.has(done)) return;
  const list = files[t.id] ?? [];
  if (!list.length) throw new Error(`Elenco dei file del template ${t.id} mancante`);
  for (let i = 0; i < list.length; i += 8) {
    await Promise.all(
      list.slice(i, i + 8).map(async (f) => store.put(prefix + f, await readPublicFile(`/t/${t.id}/${dir}/${f}`), typeOf(f), true)),
    );
  }
  await store.put(done, "", "text/plain", true);
}

async function copyPhotos(store: PublishStore, paths: string[]) {
  const supabase = await createClient();
  for (const path of paths) {
    const key = `p/${path}`;
    if (await store.has(key)) continue;
    // Con la sessione di chi pubblica: la RLS dello storage decide.
    const { data, error } = await supabase.storage.from(PHOTO_BUCKET).download(path);
    if (error || !data) throw new Error(`Foto non disponibile: ${path}`);
    await store.put(key, await data.arrayBuffer(), "image/webp", true);
  }
}

async function copyTracks(store: PublishStore, tracks: string[]) {
  for (const file of tracks) {
    const key = `m/${file}`;
    if (await store.has(key)) continue;
    const res = await fetch(libraryUrl(file));
    if (!res.ok) throw new Error(`Brano non disponibile: ${file}`);
    await store.put(key, await res.arrayBuffer(), "audio/mpeg", true);
  }
}

/** Logo dello studio: `brand.logo` arriva come percorso nello storage. */
async function copyLogo(store: PublishStore, path: string | null | undefined) {
  if (!path || (await store.has(`b/${path}`))) return;
  const res = await fetch(logoUrl(path));
  if (!res.ok) throw new Error("Logo dello studio non disponibile");
  await store.put(`b/${path}`, await res.arrayBuffer(), "image/webp", true);
}

const pointerKey = (slug: string) => `s/${slug}.json`;

/**
 * Scrive l'invito pubblicato: prima i file (template, foto, brani, pagine), per ultimo il
 * puntatore s/<slug>.json, così gli ospiti vedono la versione vecchia o quella nuova, mai
 * una a metà. Se l'indirizzo è cambiato, il vecchio rimanda al nuovo.
 */
export async function writePublication(p: {
  template: TemplateDefinition;
  content: InvitationContent;
  invitationId: string;
  slug: string;
  previousSlug: string | null;
  expiresAt: string | null;
  /** Il backoffice ripubblica senza vedere gli ospiti: la lista già online resta com'è. */
  keepGuests?: boolean;
  /** Foto della pubblicazione precedente: quelle non più nell'invito si cancellano. */
  oldPhotos?: string[];
  /** Marchio dello studio; il logo è un percorso nello storage "studio-logos". */
  brand?: Brand | null;
}): Promise<void> {
  const store = await publishStore();
  const dir = assetDir(p.template);
  const version = Date.now().toString(36);
  const plan = planPublication({ ...p, version, assetDir: dir, turnstileSiteKey: process.env.RSVP_TURNSTILE_SITEKEY || null });

  await copyTemplate(store, p.template, dir);
  await copyPhotos(store, plan.photos);
  await copyTracks(store, plan.tracks);
  await copyLogo(store, p.brand?.logo);
  await Promise.all(plan.pages.map((page) => store.put(page.key, page.html, "text/html; charset=utf-8", true)));

  await store.put(`r/${p.invitationId}.json`, JSON.stringify(plan.rsvp), "application/json");
  // I link personali della lista invitati, prima che la pagina nuova vada online.
  if (!p.keepGuests) await syncGuests(p.invitationId, p.content);
  await writeCleanup(store, p.invitationId, plan.photos, p.expiresAt);
  await store.put(pointerKey(p.slug), JSON.stringify(plan.pointer), "application/json");
  if (p.previousSlug && p.previousSlug !== p.slug) {
    const redirect: PublishedPointer = { redirect: p.slug };
    await store.put(pointerKey(p.previousSlug), JSON.stringify(redirect), "application/json");
  }

  // Pulizia: foto tolte dagli sposi e versioni vecchie delle pagine (resta la precedente, per chi la
  // sta aprendo ora). Se non riesce, l'invito è comunque online: si riprova alla prossima pubblicazione.
  try {
    const removed = (p.oldPhotos ?? []).filter((x) => !plan.photos.includes(x)).map((x) => `p/${x}`);
    const pages = await store.list(`i/${p.invitationId}/`);
    const versions = [...new Set(pages.map((k) => k.split("/")[2]))].sort((a, b) => parseInt(b, 36) - parseInt(a, 36));
    const keep = new Set(versions.slice(0, 2));
    await store.remove([...removed, ...pages.filter((k) => !keep.has(k.split("/")[2]))]);
  } catch (e) {
    console.error("Pulizia dopo la pubblicazione non riuscita", p.invitationId, e instanceof Error ? e.message : e);
  }
}
