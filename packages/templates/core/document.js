// Pagina completa di un invito, generata sul server.
// La stessa funzione serve l'anteprima del wizard (con filigrana) e, nella
// fase 3, la pubblicazione statica.

import { resolveAssets, resolveLanguage } from './l10n.js';
import { sectionTiers } from './schema.js';

const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** JSON dentro <script>: niente "</script>" né separatori di riga che rompono il parser. */
export function safeJson(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

/**
 * @param {object} p
 * @param {import('../index.js').TemplateDefinition} p.template
 * @param {object} p.content      contenuti dell'invito (come salvati nel database)
 * @param {string} [p.lang]        lingua da mostrare (tra quelle dell'invito)
 * @param {string} p.assetBase     URL della cartella del template (CSS, JS, font, foto di esempio)
 * @param {string|null} [p.mediaBase] URL da cui servire le foto caricate (upload://…)
 * @param {boolean} [p.open]       salta la busta (anteprima dentro il wizard)
 * @param {string|null} [p.watermark] testo della filigrana, null per la pagina pubblicata
 */
export function renderDocument({ template, content, lang, assetBase, mediaBase = null, open = false, watermark = null }) {
  const languages = content.languages?.length ? content.languages : ['it'];
  const pageLang = languages.includes(lang) ? lang : languages[0];
  const base = assetBase.endsWith('/') ? assetBase : `${assetBase}/`;
  const resolved = resolveAssets(resolveLanguage(content, pageLang), base, mediaBase);
  const strings = template.strings[pageLang] ?? template.strings.it;
  const ctx = template.createContext(resolved, strings);
  const tiers = sectionTiers(template.schema);
  const sections = template.renderSections(ctx, { sectionTiers: tiers });
  const dir = resolved.meta.dir;
  const title = resolved.meta?.title || `${resolved.couple?.partner1 ?? ''} & ${resolved.couple?.partner2 ?? ''}`;
  const data = { content: resolved, strings, options: { open, sectionTiers: tiers, watermark: !!watermark } };

  return `<!doctype html>
<html lang="${esc(pageLang)}" dir="${esc(dir)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
${resolved.meta?.description ? `<meta name="description" content="${esc(resolved.meta.description)}">` : ''}
<meta name="theme-color" content="${esc(template.themeColor ?? '#ffffff')}">
${template.fonts.map((f) => `<link rel="preload" href="${esc(base + f)}" as="font" type="font/woff2" crossorigin>`).join('\n')}
${template.stylesheets.map((s) => `<link rel="stylesheet" href="${esc(base + s)}">`).join('\n')}
<link rel="modulepreload" href="${esc(base + template.runtime)}">
<script type="module" src="${esc(base + template.runtime)}"></script>
${watermark ? WATERMARK_STYLE : ''}
</head>
<body${open ? ' class="is-open"' : ''}>
${template.sprite}
<div id="app"><a class="skip-link" href="#invito">${esc(strings.skipToContent)}</a><main id="invito" class="invite">${sections.map((s) => s.markup).join('')}</main></div>
<script type="application/json" id="unfold-data">${safeJson(data)}</script>
${watermark ? watermarkMarkup(watermark) : ''}
</body>
</html>`;
}

const WATERMARK_STYLE = `<style>
.unfold-watermark{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden;display:grid;grid-template-columns:repeat(2,1fr);align-content:space-around;justify-items:center;opacity:.13}
.unfold-watermark span{transform:rotate(-28deg);font:600 30px/1 'Cormorant Garamond',Georgia,serif;letter-spacing:.32em;text-transform:uppercase;color:#1F2A22;white-space:nowrap;padding:70px 0}
@media print{.unfold-watermark{opacity:.3}}
</style>`;

function watermarkMarkup(text) {
  const span = `<span>${esc(text)}</span>`;
  return `<div class="unfold-watermark" aria-hidden="true" data-watermark>${span.repeat(12)}</div>`;
}
