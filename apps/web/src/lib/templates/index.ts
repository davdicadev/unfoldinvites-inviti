import "server-only";
import { getTemplate, renderDocument, type InvitationContent, type TemplateDefinition } from "@unfold/templates";
import { publicEnv } from "@/lib/env";
import { buildFrameCsp } from "@/lib/security/csp";
import { assetDir } from "./assets";

/** Da qui il browser carica le foto private degli sposi (solo il proprietario le vede). */
export const MEDIA_BASE = "/frame/media/";

export function assetBase(t: TemplateDefinition): string {
  return `/t/${t.id}/${assetDir(t)}/`;
}

/** Pagina dell'invito in anteprima: filigrana sempre presente. */
export function previewHtml(t: TemplateDefinition, content: InvitationContent, opts: { lang?: string; open?: boolean }): string {
  const languages = content.languages?.length ? content.languages : ["it"];
  const lang = opts.lang && languages.includes(opts.lang as never) ? opts.lang : languages[0];
  const watermark = t.strings[lang]?.["preview.watermark"] ?? t.strings.it["preview.watermark"] ?? "Preview";
  return renderDocument({ template: t, content, lang, assetBase: assetBase(t), mediaBase: MEDIA_BASE, open: opts.open, watermark });
}

export function frameResponse(html: string, status = 200): Response {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": buildFrameCsp({ supabaseUrl: publicEnv.NEXT_PUBLIC_SUPABASE_URL }),
      "X-Frame-Options": "SAMEORIGIN",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export { getTemplate };
