// Sezione libera: titolo, foto facoltativa e testo (gli a capo restano); in fondo un ramo di limone.
import { html, lines } from '../../madreperla/lib/html.js';
import { art, head, photo } from './common.js';

export const meta = {};

export function render(s) {
  return html`${head(s.eyebrow, s.title)}
    ${s.photo?.src ? html`<div class="free__photo">${photo(s.photo)}</div>` : ''}
    ${s.text ? html`<p class="body free__text">${lines(s.text)}</p>` : ''}
    ${art('ramo', 'free__ramo')}`;
}
