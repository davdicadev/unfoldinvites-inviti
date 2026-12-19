// La nostra storia: foto ad arco (facoltativa; senza, un ramo di limone), testo e firma.
import { html, lines } from '../../madreperla/lib/html.js';
import { art, head, photo } from './common.js';

export const meta = {};

export function render(s, ctx) {
  const main = (s.photos || []).find((p) => p?.src);
  const { couple } = ctx.content;
  return html`${head(s.eyebrow, s.title)}
    ${main ? html`<div class="arch story__arch"><div class="arch__in">${photo(main, 'arch__img')}</div></div>` : art('ramo', 'story__ramo')}
    ${s.text ? html`<p class="body story__text">${lines(s.text)}</p>` : ''}
    <p class="story__sign">${couple.partner1} &amp; ${couple.partner2}</p>`;
}
