// Marchio dello studio (Unfold Pro): logo piccolo sulla busta chiusa e firma in chiusura.
// Non sta nei contenuti dell'invito: lo aggiunge la piattaforma, uguale in ogni template.
import { esc } from './escape.js';

const LINE = { it: 'Curato da', en: 'Curated by' };

const link = (brand, cls, inner) => (/^https:\/\//.test(brand.href ?? '')
  ? `<a class="${cls}" href="${esc(brand.href)}" target="_blank" rel="noopener">${inner}</a>`
  : `<p class="${cls}">${inner}</p>`);

/** Firma in chiusura, sopra quella di Unfold. */
export function brandClosing(brand, lang) {
  const line = brand.line || `${LINE[lang] ?? LINE.it} ${brand.name}`;
  return link(brand, 'unfold-brand', `${brand.logo ? `<img src="${esc(brand.logo)}" alt="" loading="lazy" decoding="async">` : ''}<span>${esc(line)}</span>`);
}

/** Etichetta sulla busta chiusa: sparisce quando si apre. */
export function brandSeal(brand) {
  return link(brand, 'unfold-brand-seal', brand.logo ? `<img src="${esc(brand.logo)}" alt="${esc(brand.name)}">` : esc(brand.name));
}

export const BRAND_STYLE = `<style>
.unfold-brand{display:inline-flex;flex-direction:column;align-items:center;gap:12px;min-height:44px;justify-content:center;margin:40px auto 0;color:inherit;text-decoration:none;font-size:16px;line-height:1.4;text-align:center}
.unfold-brand img{display:block;max-width:150px;max-height:56px;width:auto;height:auto}
a.unfold-brand span{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
.unfold-brand-seal{display:none}
html.is-sealed .unfold-brand-seal{position:fixed;z-index:2147481000;inset-block-start:calc(12px + env(safe-area-inset-top,0px));inset-inline-start:12px;display:flex;align-items:center;max-width:46vw;min-height:44px;margin:0;padding:6px 14px;border-radius:999px;background:rgba(255,253,249,.9);box-shadow:0 2px 10px rgba(40,30,20,.12);color:#2A2622;font:500 12px/1.2 system-ui,sans-serif;text-decoration:none;transition:opacity .4s}
.unfold-brand-seal img{display:block;max-width:110px;max-height:30px;width:auto;height:auto}
html:has([data-state="opening"]) .unfold-brand-seal,html:has([data-state="skipping"]) .unfold-brand-seal{opacity:0;pointer-events:none}
</style>`;
