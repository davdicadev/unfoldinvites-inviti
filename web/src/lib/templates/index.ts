import "server-only";
import { getTemplate, renderDocument, type Brand, type InvitationContent, type TemplateDefinition } from "@unfold/templates";
import { buildFrameCsp } from "@/lib/security/csp";
import { assetDir } from "./assets";
import { resolveLibraryMusic } from "@/lib/editor/music";

export function assetBase(t: TemplateDefinition): string {
  return `/t/${t.id}/${assetDir(t)}/`;
}

/** Testo della filigrana (D4-Anteprima): lo decide la piattaforma, non il template. */
const WATERMARK: Record<string, string> = { it: "Anteprima · Unfold", en: "Preview · Unfold" };

/** Da dove l'editor e l'anteprima leggono le foto caricate (vedi app/frame/media). */
export const MEDIA_BASE = "/frame/media/";

/** Pagina dell'invito in anteprima: la filigrana c'è sempre. */
export function previewHtml(t: TemplateDefinition, content: InvitationContent, opts: { lang?: string | null; open?: boolean; brand?: Brand | null; mediaBase?: string }): string {
  const languages = content.languages?.length ? content.languages : ["it"];
  const lang = opts.lang && (languages as string[]).includes(opts.lang) ? opts.lang : languages[0];
  return renderDocument({ template: t, content: resolveLibraryMusic(content), lang, assetBase: assetBase(t), mediaBase: opts.mediaBase ?? MEDIA_BASE, open: opts.open, brand: opts.brand, watermark: WATERMARK[lang] ?? WATERMARK.it });
}

export function frameResponse(html: string, status = 200): Response {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": buildFrameCsp({ mediaOrigins: process.env.NEXT_PUBLIC_SUPABASE_URL ? [process.env.NEXT_PUBLIC_SUPABASE_URL] : [] }),
      "X-Frame-Options": "SAMEORIGIN",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export { getTemplate };
