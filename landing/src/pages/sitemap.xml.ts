import type { APIRoute } from 'astro';
import { langs, pageUrl, type PageKey } from '../i18n';

// Solo le pagine da indicizzare (la pagina di ringraziamento ha noindex), con le versioni nelle altre lingue.
const pages: PageKey[] = ['home', 'terms', 'privacy', 'cookie'];

export const GET: APIRoute = ({ site }) => {
  const abs = (p: string) => new URL(p, site).href;
  const urls = pages.flatMap((page) =>
    langs.map((lang) => {
      const alts = langs
        .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${abs(pageUrl(l, page))}"/>`)
        .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(pageUrl(langs[0], page))}"/>`)
        .join('\n');
      return `  <url>\n    <loc>${abs(pageUrl(lang, page))}</loc>\n${alts}\n  </url>`;
    }),
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
