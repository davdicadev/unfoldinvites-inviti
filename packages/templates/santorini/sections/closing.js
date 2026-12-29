// Chiusura e firma: anelli, messaggio, saluto, nomi; in fondo il mare.
import { html, raw } from '../../madreperla/lib/html.js';
import { ornament } from '../lib/ornaments.js';

export const meta = { surface: 'lime' };

export function render(s, ctx) {
  const { couple } = ctx.content;
  return html`<div class="closing__sea" aria-hidden="true"></div>
    <div class="closing__body">
      ${ornament('anelli', 84, 52, 'closing__rings')}
      <p class="closing__msg">${s.message}</p>
      ${s.signoff ? html`<p class="lbl closing__signoff">${s.signoff}</p>` : ''}
      <p class="closing__names">${couple.partner1} <span class="names__and">&amp;</span> ${couple.partner2}</p>
      ${raw(ctx.brandMarkup ?? '')}
      <a class="closing__signature" href="https://unfoldinvites.com" target="_blank" rel="noopener" aria-label="${ctx.t('signatureLabel')}">${ctx.t('closing.signature')}</a>
    </div>`;
}
