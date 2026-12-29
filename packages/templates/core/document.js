// Pagina completa di un invito, generata sul server.
// La stessa funzione serve l'anteprima del wizard (con filigrana) e, nella
// fase 3, la pubblicazione statica.

import { resolveAssets, resolveLanguage } from './l10n.js';
import { sectionTiers } from './schema.js';
import { BRAND_STYLE, brandClosing, brandSeal } from './brand.js';
import { esc } from './escape.js';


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
 * @param {((lang: string) => string)|null} [p.languageHref] link alle altre lingue (selettore per gli ospiti)
 * @param {{name: string, line?: string|null, logo?: string|null, href?: string|null}|null} [p.brand] marchio dello studio che ha preparato l'invito
 * @param {boolean} [p.offline] versione da aprire con un doppio clic (ZIP): script classico in un solo file
 */
/**
 * Il JavaScript dell'invito, raccolto in un solo modulo (web/scripts/sync-templates.mjs):
 * una richiesta invece di una catena di import, così la busta compare prima sui telefoni.
 * Sta in bundle/, un livello sotto la radice del template come i file in effects/ e lib/,
 * perché i percorsi calcolati da import.meta.url (es. "../assets/") restino giusti.
 */
export function runtimePath(template) {
  return `bundle/${template.runtime}`;
}

export function renderDocument({ template, content, lang, assetBase, mediaBase = null, open = false, watermark = null, languageHref = null, offline = false, brand = null }) {
  const languages = content.languages?.length ? content.languages : ['it'];
  const pageLang = languages.includes(lang) ? lang : languages[0];
  const base = assetBase.endsWith('/') ? assetBase : `${assetBase}/`;
  const resolved = resolveAssets(resolveLanguage(content, pageLang), base, mediaBase);
  const strings = template.strings[pageLang] ?? template.strings.it;
  const ctx = template.createContext(resolved, strings);
  ctx.brandMarkup = brand ? brandClosing(brand, pageLang) : '';
  const tiers = sectionTiers(template.schema);
  const sections = template.renderSections(ctx, { sectionTiers: tiers });
  const dir = resolved.meta.dir;
  const title = resolved.meta?.title || `${resolved.couple?.partner1 ?? ''} & ${resolved.couple?.partner2 ?? ''}`;
  const data = { content: resolved, strings, options: { open, sectionTiers: tiers, watermark: !!watermark } };

  return `<!doctype html>
<html lang="${esc(pageLang)}" dir="${esc(dir)}"${open ? '' : ' class="is-booting"'}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
${resolved.meta?.description ? `<meta name="description" content="${esc(resolved.meta.description)}">` : ''}
<meta name="theme-color" content="${esc(template.themeColor ?? '#ffffff')}">
${offline ? '' : template.fonts.map((f) => `<link rel="preload" href="${esc(base + f)}" as="font" type="font/woff2" crossorigin>`).join('\n')}
${template.stylesheets.map((s) => `<link rel="stylesheet" href="${esc(base + s)}">`).join('\n')}
${offline
    ? `<script src="${esc(`${base}offline/bundle.js`)}" defer></script>`
    : `<link rel="modulepreload" href="${esc(base + runtimePath(template))}">\n<script type="module" src="${esc(base + runtimePath(template))}"></script>`}
${watermark ? WATERMARK_STYLE : ''}
${languageHref && languages.length > 1 ? LANG_STYLE : ''}
${brand ? BRAND_STYLE : ''}
</head>
<body${open ? ' class="is-open"' : ''}>
${template.sprite}
<div id="app"><a class="skip-link" href="#invito">${esc(strings.skipToContent)}</a><main id="invito" class="invite">${sections.map((s) => s.markup).join('')}</main></div>
<script type="application/json" id="unfold-data">${safeJson(data)}</script>
${languageHref && languages.length > 1 ? languageSwitch(languages, pageLang, languageHref) : ''}
${brand && !open ? brandSeal(brand) : ''}
${watermark ? watermarkMarkup(watermark) : ''}
</body>
</html>`;
}

/**
 * Pagina di chiusura: dopo la scadenza sostituisce l'invito. Solo nomi, data e
 * ringraziamento, nello stile del template: niente luoghi, foto, IBAN o risposte.
 */
export function renderClosingDocument({ template, content, assetBase }) {
  const lang = content.languages?.[0] ?? 'it';
  const base = assetBase.endsWith('/') ? assetBase : `${assetBase}/`;
  const resolved = resolveLanguage(content, lang);
  const strings = template.strings[lang] ?? template.strings.it;
  const ctx = template.createContext(resolved, strings);
  const p1 = resolved.couple?.partner1 ?? '';
  const p2 = resolved.couple?.partner2 ?? '';
  const main = (resolved.days ?? []).find((d) => d.main) ?? resolved.days?.[0];
  const date = main ? ctx.fmt.dateLong(`${main.date}T12:00:00`) : '';
  const t = (k) => strings[k] ?? '';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${esc(resolved.meta.dir)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>${esc(`${p1} & ${p2}`)}</title>
${template.stylesheets.map((s) => `<link rel="stylesheet" href="${esc(base + s)}">`).join('\n')}
</head>
<body>
<main class="farewell"><div class="farewell__inner">
<p class="farewell__names${[p1, p2].some((n) => String(n).length > 12) ? ' farewell__names--long' : ''}">${esc(p1)}<br>&amp;<br>${esc(p2)}</p>
<p class="farewell__date">${esc(date)}</p>
<p class="farewell__thanks">${esc(t('farewell.thanks'))}</p>
${t('farewell.text') ? `<p class="farewell__text">${esc(t('farewell.text'))}</p>` : ''}
</div></main>
</body>
</html>`;
}

const LANG_NAMES = { it: 'Italiano', en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', pt: 'Português', nl: 'Nederlands', ar: 'العربية' };

/** Selettore della lingua per gli ospiti: link semplici, funziona anche senza JavaScript. */
function languageSwitch(languages, current, href) {
  const items = languages.map((l) => (l === current
    ? `<span aria-current="true" lang="${esc(l)}" title="${esc(LANG_NAMES[l] ?? l)}">${esc(l.toUpperCase())}</span>`
    : `<a href="${esc(href(l))}" hreflang="${esc(l)}" lang="${esc(l)}" title="${esc(LANG_NAMES[l] ?? l)}">${esc(l.toUpperCase())}</a>`)).join('');
  return `<nav class="unfold-lang" aria-label="Language / Lingua">${items}</nav>`;
}

const LANG_STYLE = `<style>
.unfold-lang{position:fixed;z-index:2147482000;inset-block-start:calc(12px + env(safe-area-inset-top,0px));inset-inline-end:12px;display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(255,253,249,.86);box-shadow:0 2px 10px rgba(40,30,20,.12);backdrop-filter:blur(6px)}
.unfold-lang a,.unfold-lang span{min-width:40px;min-height:36px;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;font:600 12px/1 system-ui,sans-serif;letter-spacing:.06em;color:#3E4E6B;text-decoration:none}
.unfold-lang span{background:#3E4E6B;color:#fff}
</style>`;

const WATERMARK_STYLE = `<style>
.unfold-watermark{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden;display:grid;grid-template-columns:repeat(2,1fr);align-content:space-around;justify-items:center;opacity:.13}
.unfold-watermark span{transform:rotate(-28deg);font:600 30px/1 'Cormorant Garamond',Georgia,serif;letter-spacing:.32em;text-transform:uppercase;color:#1F2A22;white-space:nowrap;padding:70px 0}
@media print{.unfold-watermark{opacity:.3}}
</style>`;

function watermarkMarkup(text) {
  const span = `<span>${esc(text)}</span>`;
  return `<div class="unfold-watermark" aria-hidden="true" data-watermark>${span.repeat(12)}</div>`;
}
