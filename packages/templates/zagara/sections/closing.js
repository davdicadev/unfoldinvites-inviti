// Finale: l'arco sul mare che sfuma nella carta, il limone, il messaggio, la firma degli sposi
// e quella di Unfold. Quando entra nello schermo cadono i petali di zagara (lib/boot.js).
import { html, raw } from '../../madreperla/lib/html.js';
import { limone } from '../lib/ornaments.js';
import { art, longNames, nameSpans } from './common.js';

export const meta = { band: false };

export function render(s, ctx) {
  const { couple, event } = ctx.content;
  return html`${art('arco-finale', 'closing__art')}
    <div class="closing__body">
      ${limone('closing__lemon')}
      ${s.message ? html`<p class="closing__msg">${s.message}</p>` : ''}
      ${s.signoff ? html`<p class="closing__signoff">${s.signoff}</p>` : ''}
      <p class="closing__names${longNames(couple) ? ' closing__names--long' : ''}">${nameSpans(couple)}</p>
      <p class="lbl closing__date">${ctx.fmt.dateNumeric(event.start)} · ${event.city || event.place}</p>
      ${raw(ctx.brandMarkup ?? '')}
      <a class="closing__signature" href="https://unfoldinvites.com" target="_blank" rel="noopener" aria-label="${ctx.t('signatureLabel')}">${ctx.t('signature')}</a>
    </div>`;
}
