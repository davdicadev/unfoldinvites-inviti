import { renderClosingDocument, renderDocument, type Brand, type InvitationContent, type TemplateDefinition } from "@unfold/templates";
import { uploadRefs } from "@/lib/editor/media-check";
import { rsvpConfig, rsvpEndpoint, type RsvpConfig } from "./rsvp";

/** Prefisso degli URL dei file degli inviti pubblicati (non può essere uno slug: inizia con "_"). */
export const PUBLIC_PREFIX = "/_u/";
const LIBRARY = "library://";
const TRACK = /^[a-z0-9][a-z0-9-]{0,80}\.mp3$/;

export type PublishedPointer = { invitation: string; version: string; languages: string[]; days?: string[]; expiresAt: string | null } | { redirect: string };

export type PublishPlan = {
  /** Pagine HTML da scrivere: una per lingua, più la pagina di chiusura dopo la scadenza. */
  pages: Array<{ key: string; html: string }>;
  /** Foto caricate da copiare (percorsi nello storage, uguali alla chiave dopo "p/"). */
  photos: string[];
  /** Brani della libreria da copiare (nome del file, chiave dopo "m/"). */
  tracks: string[];
  /** Regole per le risposte degli ospiti, in r/<invito>.json. */
  rsvp: RsvpConfig;
  /** Puntatore da scrivere per ultimo in s/<slug>.json. */
  pointer: PublishedPointer;
};

type WithDays = InvitationContent & { days?: Array<{ id: string; main?: boolean }>; sections?: Array<{ day?: string }>; tier?: string };

/** I contenuti per chi è invitato solo ad alcuni giorni: spariscono gli altri giorni e le loro sezioni. */
export function onlyDays(content: InvitationContent, ids: string[]): InvitationContent {
  const c = content as WithDays;
  return {
    ...c,
    onlyDays: true,
    days: c.days?.filter((d) => ids.includes(d.id)),
    sections: c.sections?.filter((s) => !s.day || ids.includes(s.day)),
  } as InvitationContent;
}

/** Tutte le combinazioni di giorni tranne quella completa (d1, d2, d1-d2, …). */
function dayChoices(ids: string[]): string[][] {
  return Array.from({ length: 2 ** ids.length - 2 }, (_, n) => ids.filter((_, i) => ((n + 1) >> i) & 1));
}

/** URL della pagina di un invito pubblicato, per lingua (la principale senza suffisso). */
export function pageHref(slug: string, lang: string, main: string): string {
  return lang === main ? `/${slug}` : `/${slug}/${lang}`;
}

/**
 * Cosa scrivere per pubblicare un invito: le pagine (senza filigrana) con gli URL dei file
 * pubblicati, e l'elenco di foto e brani da copiare. Non tocca la rete né lo storage.
 */
export function planPublication(p: {
  template: TemplateDefinition;
  content: InvitationContent;
  invitationId: string;
  slug: string;
  version: string;
  assetDir: string;
  /** Fine della pubblicazione (12 mesi dopo l'evento): poi il Worker mostra closing.html. */
  expiresAt: string | null;
  /** Chiave pubblica di Turnstile per il modulo RSVP (senza, nessun controllo anti-robot). */
  turnstileSiteKey?: string | null;
  /** Marchio dello studio; il logo è copiato in b/<percorso>. */
  brand?: Brand | null;
}): PublishPlan {
  const brand = p.brand ? { ...p.brand, logo: p.brand.logo && `${PUBLIC_PREFIX}b/${p.brand.logo}` } : null;
  const languages = (p.content.languages?.length ? p.content.languages : ["it"]) as string[];
  const main = languages[0];
  const tracks: string[] = [];
  let content = p.content;
  const music = content.music as { src?: string } | null | undefined;
  if (music?.src?.startsWith(LIBRARY)) {
    const file = music.src.slice(LIBRARY.length);
    if (TRACK.test(file)) {
      tracks.push(file);
      content = { ...content, music: { ...music, src: `${PUBLIC_PREFIX}m/${file}` } } as InvitationContent;
    } else {
      content = { ...content, music: null } as InvitationContent;
    }
  }
  // Indirizzo e chiave li decide sempre la pubblicazione, mai i contenuti salvati.
  const rsvp = rsvpConfig(content);
  if (content.rsvp || rsvp.enabled) {
    content = {
      ...content,
      rsvp: { ...(content.rsvp as object | undefined), endpoint: rsvp.enabled ? rsvpEndpoint(p.invitationId) : null, turnstileSiteKey: (rsvp.enabled && p.turnstileSiteKey) || null },
    } as InvitationContent;
  }
  const photos = [...uploadRefs(content, p.invitationId)];
  const assetBase = `${PUBLIC_PREFIX}t/${p.template.id}/${p.assetDir}/`;
  // Con Complete e più giorni: una pagina per ogni combinazione di giorni, per i link personali.
  const dayIds = ((content as WithDays).days ?? []).map((d) => d.id);
  const personal = (content as WithDays).tier === "complete" && dayIds.length > 1 ? dayChoices(dayIds) : [];
  const variants = [{ suffix: "", content }, ...personal.map((ids) => ({ suffix: `.${ids.join("-")}`, content: onlyDays(content, ids) }))];
  const pages = languages.flatMap((lang) => variants.map((v) => ({
    key: `i/${p.invitationId}/${p.version}/${lang === main ? "index" : lang}${v.suffix}.html`,
    html: renderDocument({
      template: p.template,
      content: v.content,
      lang,
      assetBase,
      mediaBase: (path: string) => `${PUBLIC_PREFIX}p/${path}`,
      watermark: null,
      brand,
      languageHref: (l: string) => pageHref(p.slug, l, main),
    }),
  })));
  pages.push({ key: `i/${p.invitationId}/${p.version}/closing.html`, html: renderClosingDocument({ template: p.template, content, assetBase }) });
  return { pages, photos, tracks, rsvp, pointer: { invitation: p.invitationId, version: p.version, languages, days: dayIds, expiresAt: p.expiresAt } };
}
