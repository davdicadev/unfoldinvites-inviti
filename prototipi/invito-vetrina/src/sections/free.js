// Sezione libera: riquadro a doppia cornice, testo da 1 a 8 righe, foto facoltativa.
// Si può ripetere più volte nella pagina.
import { html, lines } from '../lib/html.js';
import { photo } from './story.js';

export const meta = { tone: 'light' };

export function render(s) {
  return html`<div class="free">
    <svg class="free__orn" width="64" height="40" aria-hidden="true" focusable="false" data-reveal><use href="#o-blossom" fill="#EFE6D9" stroke="#B9A688" stroke-width="0.9"/></svg>
    ${s.eyebrow ? html`<p class="lbl free__lbl" data-reveal>${s.eyebrow}</p>` : ''}
    <h2 class="free__title" data-reveal>${s.title}</h2>
    <div class="rule" data-reveal></div>
    <p class="body-text free__text" data-reveal>${lines(s.text)}</p>
    ${s.photo?.src ? html`<div class="free__photo" data-reveal>${photo(s.photo)}</div>` : ''}
  </div>`;
}
