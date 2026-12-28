// Dress code: stile in maiuscoletto cobalto, quadro degli abiti estivi, testo e colori consigliati.
import { html } from '../../madreperla/lib/html.js';
import { art, head } from './common.js';

export const meta = {};

/** Solo colori esadecimali: il valore finisce in un attributo style. */
function safeColor(c) {
  return /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#DCCBAE';
}

export function render(s, ctx) {
  return html`${head(s.eyebrow, s.title, s.style ? html`<p class="dress__style">${s.style}</p>` : '')}
    ${art('dresscode', 'dress__art')}
    ${s.text ? html`<p class="body dress__text">${s.text}</p>` : ''}
    ${s.palette?.length ? html`<p class="lbl dress__pal">${ctx.t('dresscode.palette')}</p>
      <ul class="swatches${s.showSwatches === false ? ' swatches--names' : ''}">
        ${s.palette.map((c) => html`<li class="swatch">${s.showSwatches === false ? '' : html`<span class="swatch__chip" style="background:${safeColor(c.color)}"></span>`}<span class="swatch__name">${c.name}</span></li>`)}
      </ul>` : ''}
    ${s.avoid ? html`<p class="dress__avoid">${s.avoid}</p>` : ''}`;
}
