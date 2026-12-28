// Dress code: cappello di paglia con il nastro, stile, testo e colori consigliati.
import { html } from '../../madreperla/lib/html.js';
import { ornament } from '../lib/ornaments.js';

export const meta = {};

/** Solo colori esadecimali: il valore finisce in un attributo style. */
function safeColor(c) {
  return /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#D9C7A7';
}

export function render(s, ctx) {
  return html`<header class="sec-head">
      ${ornament('cappello', 150, 96, 'dress__hat')}
      <p class="lbl">${s.eyebrow}</p>
      <h2 class="title">${s.title}</h2>
      ${s.style ? html`<p class="phrase dress__style">${s.style}</p>` : ''}
    </header>
    ${s.text ? html`<p class="body dress__text">${s.text}</p>` : ''}
    ${s.palette?.length ? html`<p class="lbl dress__pal">${ctx.t('dresscode.palette')}</p>
      <ul class="swatches${s.showSwatches === false ? ' swatches--names' : ''}">
        ${s.palette.map((c) => html`<li class="swatch">${s.showSwatches === false ? '' : html`<span class="swatch__chip" style="background:${safeColor(c.color)}"></span>`}<span class="swatch__name">${c.name}</span></li>`)}
      </ul>` : ''}
    ${s.avoid ? html`<p class="dress__avoid">${s.avoid}</p>` : ''}`;
}
