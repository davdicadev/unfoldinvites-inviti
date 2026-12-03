// Sezione libera: titolo, foto facoltativa e testo (gli a capo restano). Si può ripetere.
import { html, lines } from '../../madreperla/lib/html.js';
import { tratto } from '../lib/ornaments.js';
import { photo } from './story.js';

export const meta = {};

export function render(s) {
  return html`<header class="sec-head">
      ${s.eyebrow ? html`<p class="lbl">${s.eyebrow}</p>` : ''}
      <h2 class="title">${s.title}</h2>
    </header>
    ${s.photo?.src ? html`<div class="free__photo">${photo(s.photo)}</div>` : ''}
    <p class="body free__text">${lines(s.text)}</p>
    ${tratto('free__end')}`;
}
