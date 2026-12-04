// Copertina: fascia di maioliche, due rami di limone che oscillano, i nomi in Bodoni corsivo,
// la data e, nella cornice ad arco, la baia dipinta (che si muove piano) o la foto della coppia.
import { html } from '../../madreperla/lib/html.js';
import { band, icon, limone } from '../lib/ornaments.js';
import { names, photo } from './common.js';
import { mountBay } from '../lib/media.js';

export const meta = { band: false, fullscreen: true };

export function render(s, ctx) {
  const { couple, event } = ctx.content;
  const withPhoto = Boolean(s.photo?.src);
  return html`${band('band--tall')}
    <div class="branch branch--l" aria-hidden="true"></div>
    <div class="branch branch--r" aria-hidden="true"></div>
    <div class="cover">
      <p class="lbl cover__intro">${s.intro}</p>
      ${names(couple)}
      ${s.outro ? html`<p class="cover__outro">${s.outro}</p>` : ''}
      ${limone('cover__lemon')}
      <p class="cover__date">${ctx.fmt.dateLong(event.start)}</p>
      <p class="lbl cover__place">${event.place}</p>
      <div class="arch cover__arch${withPhoto ? ' arch--photo' : ''}"><div class="arch__in">
        ${withPhoto ? photo(s.photo, 'arch__img', { eager: true }) : html`<div class="arch__bay" data-bay role="img" aria-label="${ctx.t('cover.bayAlt')}"></div>`}
      </div></div>
      <a class="cover__scroll" href="#after-cover" aria-label="${ctx.t('cover.scrollHint')}">${icon('arrow-down', 26, { strokeWidth: 1.3 })}</a>
    </div>
    <span id="after-cover" class="visually-hidden"></span>`;
}

export function enhance(el, s, ctx) {
  const bay = el.querySelector('[data-bay]');
  if (bay) mountBay(bay, ctx);
}
