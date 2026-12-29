import { renderDocument, type Brand, type InvitationContent, type TemplateDefinition } from "@unfold/templates";
import { uploadRefs } from "@/lib/editor/media-check";

/** Cosa mettere nello ZIP offline: le pagine già pronte e da dove il browser scarica gli altri file. */
export type OfflinePlan = { name: string; pages: Array<{ path: string; html: string }>; files: Array<{ path: string; url: string }> };

const LIBRARY = "library://";
/** File del template che servono solo online o all'editor. */
const ONLINE_ONLY = /^(?:bundle|lib|sections|i18n|effects)\/|^(?:main(?:-popup)?|render)\.js$|^assets\/(?:preview\/|og-image|apple-touch)/;

/**
 * L'invito da tenere per sempre, da aprire con un doppio clic su index.html: senza filigrana e
 * senza il modulo di risposta, che ha bisogno di internet. Lo ZIP lo compone il browser.
 */
export function planOffline(p: {
  template: TemplateDefinition;
  content: InvitationContent;
  invitationId: string;
  slug: string;
  /** Cartella pubblica del template sulla piattaforma (/t/<id>/<impronta>/) e i suoi file. */
  assetBase: string;
  assets: string[];
  mediaBase: string;
  trackUrl: (file: string) => string;
  /** Marchio dello studio, con l'indirizzo completo del logo. */
  brand?: Brand | null;
}): OfflinePlan {
  const files: OfflinePlan["files"] = [];
  if (p.brand?.logo) files.push({ path: "foto/marchio.webp", url: p.brand.logo });
  const brand = p.brand ? { ...p.brand, logo: p.brand.logo && "foto/marchio.webp" } : null;
  const c = p.content as InvitationContent & { sections?: Array<{ type: string }>; music?: { src?: string } | null };
  let music = c.music;
  if (music?.src?.startsWith(LIBRARY)) {
    const file = music.src.slice(LIBRARY.length);
    files.push({ path: `musica/${file}`, url: p.trackUrl(file) });
    music = { ...music, src: `musica/${file}` };
  }
  const content = { ...c, music, sections: c.sections?.filter((s) => s.type !== "rsvp") } as InvitationContent;
  for (const path of uploadRefs(content, p.invitationId)) files.push({ path: `foto/${path.split("/").pop()}`, url: p.mediaBase + path });

  const languages = (content.languages?.length ? content.languages : ["it"]) as string[];
  const file = (lang: string) => (lang === languages[0] ? "index.html" : `${lang}.html`);
  const pages = languages.map((lang) => ({
    path: file(lang),
    html: renderDocument({
      template: p.template,
      content,
      lang,
      assetBase: "file/",
      mediaBase: (path: string) => `foto/${path.split("/").pop()}`,
      watermark: null,
      brand,
      languageHref: file,
      offline: true,
    }),
  }));
  // Foto e brani di esempio del template: solo quelli davvero usati.
  const used = (f: string) => !/^assets\/(?:photos|audio)\//.test(f) || pages.some((page) => page.html.includes(f));
  for (const f of p.assets) if (!ONLINE_ONLY.test(f) && used(f)) files.push({ path: `file/${f}`, url: p.assetBase + f });
  return { name: p.slug, pages, files };
}
