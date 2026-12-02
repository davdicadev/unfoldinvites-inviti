import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { renderClosingDocument, renderDocument, type InvitationContent, type TemplateDefinition } from "@unfold/templates";
import { createClient } from "@/lib/supabase/server";
import { assetDir } from "@/lib/templates/assets";
import { rsvpEnabled, rsvpEndpoint } from "./rsvp";
import { hasObject, putObject } from "./worker-client";

const TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json",
  ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".mp3": "audio/mpeg", ".txt": "text/plain; charset=utf-8",
};

const templateAssetBase = (t: TemplateDefinition) => `/t/${t.id}/${assetDir(t)}/`;

/** File del template sul disco (cartella pubblica generata da templates:sync). */
async function listFiles(dir: string, base = dir): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listFiles(full, base)));
    else out.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return out;
}

/** Carica su R2 i file del template, una volta per impronta (sono immutabili). */
export async function ensureTemplateAssets(t: TemplateDefinition): Promise<void> {
  const prefix = `templates/${t.id}/${assetDir(t)}`;
  const marker = `${prefix}/.complete.json`;
  if (await hasObject(marker)) return;
  const dir = path.join(process.cwd(), "public", "t", t.id, assetDir(t));
  const files = (await listFiles(dir)).filter((f) => TYPES[path.extname(f)] && !f.includes(".."));
  // A gruppi, per non aprire troppe connessioni insieme.
  for (let i = 0; i < files.length; i += 8) {
    await Promise.all(files.slice(i, i + 8).map(async (f) => putObject(`${prefix}/${f}`, await readFile(path.join(dir, f)), TYPES[path.extname(f)])));
  }
  await putObject(marker, JSON.stringify({ files: files.length, at: new Date().toISOString() }), "application/json");
}

type UploadSrc = string; // upload://<utente>/<invito>/<file>.webp

function collectUploads(value: unknown, out = new Set<UploadSrc>()): Set<UploadSrc> {
  if (Array.isArray(value)) value.forEach((v) => collectUploads(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => collectUploads(v, out));
  else if (typeof value === "string" && value.startsWith("upload://")) out.add(value);
  return out;
}

/**
 * Prepara e carica i file di un invito (non ancora visibile: lo rende online activate()).
 * Le foto passano dallo storage privato di Supabase a R2; la musica si copia su R2,
 * così l'invito pubblicato non dipende dalla piattaforma.
 */
export async function uploadSite(opts: { id: string; template: TemplateDefinition; content: InvitationContent }): Promise<void> {
  const { id, template } = opts;
  const content = structuredClone(opts.content);
  await ensureTemplateAssets(template);
  const supabase = await createClient();

  // Foto degli sposi.
  for (const src of collectUploads(content)) {
    const storagePath = src.slice("upload://".length);
    const file = storagePath.split("/").pop()!;
    const { data, error } = await supabase.storage.from("invitation-photos").download(storagePath);
    if (error || !data) throw new Error(`Foto non trovata: ${file}`);
    await putObject(`sites/${id}/media/${file}`, Buffer.from(await data.arrayBuffer()), "image/webp");
  }

  // Musica della libreria: si copia su R2 e si serve da /a/music/.
  const music = content.music as { src?: string } | null | undefined;
  if (music?.src && !music.src.startsWith("assets/")) {
    const file = music.src.split("/").pop()!;
    if (!/^[a-z0-9][a-z0-9._-]{0,80}\.mp3$/.test(file)) throw new Error("Brano non valido");
    if (!(await hasObject(`music/${file}`))) {
      const res = await fetch(music.src);
      if (!res.ok) throw new Error("Brano non disponibile");
      await putObject(`music/${file}`, Buffer.from(await res.arrayBuffer()), "audio/mpeg");
    }
    music.src = `/a/music/${file}`;
  }

  // Risposte degli ospiti: al Worker, solo se l'RSVP è incluso e acceso.
  // Il Save the Date non ha le impostazioni delle risposte.
  if (content.rsvp) {
    const on = rsvpEnabled(content);
    content.rsvp = {
      ...(content.rsvp as object),
      endpoint: on ? rsvpEndpoint(id) : null,
      // Verifica anti-bot sul modulo (in locale non c'è la chiave: niente widget).
      turnstileSiteKey: on ? (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null) : null,
    };
  }

  const assetBase = templateAssetBase(template);
  const mediaBase = (p: string) => `/m/${id}/${p.split("/").pop()}`;
  // Una pagina per lingua: index.html (principale) e index.<lingua>.html; il selettore porta da una all'altra.
  const [primary, ...others] = content.languages;
  const languageHref = (l: string) => (l === primary ? "?" : `?lang=${l}`);
  for (const lang of [primary, ...others]) {
    const html = renderDocument({ template, content, lang, assetBase, mediaBase, open: false, watermark: null, languageHref });
    await putObject(lang === primary ? `sites/${id}/index.html` : `sites/${id}/index.${lang}.html`, html, "text/html; charset=utf-8");
  }
  const closing = renderClosingDocument({ template, content, assetBase });
  await putObject(`sites/${id}/closing.html`, closing, "text/html; charset=utf-8");
}
