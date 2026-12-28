// Dress code: cornice ad arco, sigillo piccolo, colori consigliati.
import { html } from '../lib/html.js';
import { leaves } from '../lib/ornaments.js';
import { waxSeal } from '../lib/wax.js';

export const meta = { tone: 'light', glow: 'rose' };

export function render(s, ctx) {
  return html`<div class="dress" data-arch data-arch-inset="12" data-arch-variant="simple" data-arch-radius="22">
    <div class="dress__content">
      <p class="lbl" data-reveal>${s.eyebrow}</p>
      <h2 class="title-display dress__title" data-reveal>${s.title}</h2>
      ${s.style ? html`<p class="dress__style" data-reveal>${s.style}</p>` : ''}
      <div data-reveal>${leaves()}</div>
      <p class="body-text dress__text" data-reveal>${s.text}</p>
      ${s.palette?.length
        ? html`<p class="lbl dress__pal-label" data-reveal>${ctx.t('dresscode.palette')}</p>
          <ul class="swatches${s.showSwatches === false ? ' swatches--names' : ''}" data-reveal>
            ${s.palette.map((c) => html`<li class="swatch">${s.showSwatches === false ? '' : html`<span class="swatch__chip" style="background:${safeColor(c.color)}"></span>`}<span class="swatch__name">${c.name}</span></li>`)}
          </ul>`
        : ''}
      ${s.avoid
        ? html`<p class="dress__avoid" data-reveal><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" focusable="false"><circle cx="17" cy="17" r="15" fill="#FFFFFF" stroke="#B9A688" stroke-width="1"/><path d="M7 27L27 7" stroke="#8B4A3E" stroke-width="1.6"/></svg>${s.avoid}</p>`
        : ''}
    </div>
    ${waxSeal(ctx.content.couple, 'dress__seal')}
  </div>`;
}

/** Solo colori esadecimali: il valore finisce in un attributo style. */
function safeColor(c) {
  return /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#D8CAB5';
}
