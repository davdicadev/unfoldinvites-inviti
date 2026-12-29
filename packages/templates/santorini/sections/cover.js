// Copertina: la porta sbiadita dietro i nomi; con la foto della coppia, una cornice ad arco come la porta.
import { html } from '../../madreperla/lib/html.js';
import { icon, ulivo } from '../lib/ornaments.js';
import { isStd, renderStdCover } from './std.js';
import { photo } from './story.js';

export const meta = { surface: 'lime', fullscreen: true };

/** Nomi lunghi (oltre 10 lettere): corpo più piccolo, a capo consentito. */
export function longNames(couple) {
  return [couple.partner1, couple.partner2].some((n) => String(n ?? '').length > 10);
}

export function render(s, ctx) {
  const { couple, event } = ctx.content;
  const long = longNames(couple) ? ' names--long' : '';
  const scroll = html`<a class="cover__scroll" href="#after-cover" aria-label="${ctx.t('cover.scrollHint')}"><span aria-hidden="true">${ctx.t('cover.scroll')}</span>${icon('arrow-down', 18, { strokeWidth: 1.5 })}</a>
    <span id="after-cover" class="visually-hidden"></span>`;

  if (s.photo?.src) {
    return html`<div class="cover cover--photo">
      <div class="cover__arch">${photo(s.photo, 'cover__img', { eager: true })}</div>
      <p class="lbl cover__intro">${s.intro}</p>
      <h1 class="names names--inline${long}"><span class="names__one">${couple.partner1}</span> <span class="names__and">&amp;</span> <span class="names__two">${couple.partner2}</span></h1>
      ${ulivo('cover__ulivo')}
      <p class="cover__date cover__date--num">${ctx.fmt.dateNumeric(event.start)}</p>
      <p class="cover__place">${event.place}</p>
    </div>${scroll}`;
  }

  if (isStd(ctx)) return html`${renderStdCover(s, ctx, long)}${scroll}`;

  return html`<div class="cover__bg" aria-hidden="true"></div>
    <div class="cover">
      <p class="lbl cover__intro">${s.intro}</p>
      <h1 class="names${long}"><span class="names__one">${couple.partner1}</span> <span class="names__and">&amp;</span> <span class="names__two">${couple.partner2}</span></h1>
      ${ulivo('cover__ulivo')}
      <p class="cover__date">${ctx.fmt.dateLong(event.start)}</p>
      <p class="cover__place">${event.place}</p>
      ${s.outro ? html`<p class="cover__outro">${s.outro}</p>` : ''}
    </div>${scroll}`;
}
