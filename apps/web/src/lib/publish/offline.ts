import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { strToU8, zipSync, type Zippable } from "fflate";
import { renderDocument, type InvitationContent, type TemplateDefinition } from "@unfold/templates";
import { resolveMusic } from "./music";
import { createClient } from "@/lib/supabase/server";
import { assetDir } from "@/lib/templates/assets";

async function addDir(zip: Zippable, dir: string, prefix: string): Promise<void> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await addDir(zip, full, `${prefix}${entry.name}/`);
    else zip[`${prefix}${entry.name}`] = new Uint8Array(await readFile(full));
  }
}

const README = (names: string) => `Invito di ${names} · versione offline

Aprite il file index.html con un doppio clic: l'invito si apre nel browser,
anche senza internet. Tenete insieme tutti i file di questa cartella.

Creato con Unfold · unfoldinvites.com
`;

/**
 * Versione offline dell'invito: un archivio ZIP che si apre nel browser con un doppio clic.
 * Stessa pagina pubblicata (busta, musica, foto), con percorsi relativi e il codice del
 * template in un solo file. Senza filigrana: è degli sposi.
 */
export async function buildOfflineZip(opts: { template: TemplateDefinition; content: InvitationContent }): Promise<Uint8Array> {
  const { template } = opts;
  const content = structuredClone(opts.content);
  const zip: Zippable = {};
  const tplDir = path.join(process.cwd(), "public", "t", template.id, assetDir(template));
  const base = `t/${template.id}/${assetDir(template)}/`;
  for (const dir of ["styles", "assets", "offline"]) await addDir(zip, path.join(tplDir, dir), `${base}${dir}/`);

  const supabase = await createClient();
  const uploads = new Set<string>();
  const collect = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(collect);
    else if (v && typeof v === "object") Object.values(v).forEach(collect);
    else if (typeof v === "string" && v.startsWith("upload://")) uploads.add(v);
  };
  collect(content);
  for (const src of uploads) {
    const storagePath = src.slice("upload://".length);
    const { data } = await supabase.storage.from("invitation-photos").download(storagePath);
    if (data) zip[`media/${storagePath.split("/").pop()}`] = new Uint8Array(await data.arrayBuffer());
  }

  // Il brano viene dalla libreria (storage), scelto dall'id: mai da un indirizzo nei contenuti.
  const music = await resolveMusic(content);
  if (music.kind === "none") content.music = null;
  if (music.kind === "library") {
    try {
      zip[`music/${music.file}`] = await music.download();
      (content.music as { src: string }).src = `music/${music.file}`;
    } catch {
      content.music = null;
    }
  }

  // La versione offline è un ricordo: niente modulo di risposta (non potrebbe inviare nulla).
  content.sections = content.sections.filter((s) => s.type !== "rsvp");

  const [primary, ...others] = content.languages;
  const languageHref = (l: string) => (l === primary ? "index.html" : `index.${l}.html`);
  for (const lang of [primary, ...others]) {
    const html = renderDocument({
      template, content, lang, assetBase: base, mediaBase: (p: string) => `media/${p.split("/").pop()}`,
      open: false, watermark: null, languageHref, offline: true,
    });
    zip[languageHref(lang)] = strToU8(html);
  }
  zip["LEGGIMI.txt"] = strToU8(README(`${content.couple.partner1} e ${content.couple.partner2}`));
  // Le foto e l'audio sono già compressi: si archiviano senza ricomprimerli.
  return zipSync(zip, { level: 6, mtime: new Date() });
}
