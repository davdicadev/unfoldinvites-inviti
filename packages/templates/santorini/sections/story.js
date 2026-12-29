// La nostra storia: foto ad arco (facoltativa) e testo; senza foto, la barca a vela.
import { cropStyle } from '../../core/photo.js';
import { html } from '../../madreperla/lib/html.js';
import { ornament, tratto } from '../lib/ornaments.js';

export const meta = {};

export function photo(p, cls = 'photo', { eager = false } = {}) {
  if (!p?.src) return '';
  const crop = cropStyle(p.crop);
  return html`<img class="${cls}" src="${p.src}" alt="${p.alt || ''}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"${p.width ? html` width="${p.width}" height="${p.height}"` : ''}${crop ? html` style="${crop}"` : ''}>`;
}

export function render(s, ctx) {
  const main = (s.photos || []).find((p) => p?.src);
  const { couple } = ctx.content;
  return html`<header class="sec-head">
      ${main ? '' : ornament('barca', 170, 120, 'story__boat')}
      <p class="lbl">${s.eyebrow}</p>
      <h2 class="title">${s.title}</h2>
    </header>
    ${main ? html`<div class="arch-frame story__arch">${photo(main)}</div>` : ''}
    ${s.text ? html`<p class="body story__text">${s.text}</p>` : ''}
    ${main ? tratto('story__end') : html`<p class="phrase story__sign">${couple.partner1} &amp; ${couple.partner2}</p>`}`;
}
