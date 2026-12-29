// Pezzi comuni alle sezioni di Zagara: intestazione, foto, illustrazioni, bottoni dei luoghi.
import { cropStyle } from '../../core/photo.js';
import { html } from '../../madreperla/lib/html.js';
import { mapsUrl } from '../../madreperla/lib/links.js';
import { icon, limone } from '../lib/ornaments.js';
import { longNames } from '../lib/names.js';

/** Etichetta ocra, titolo in Bodoni corsivo e il limone come separatore. */
export function head(eyebrow, title, extra = '', { cls = '' } = {}) {
  return html`<header class="sec-head ${cls}">
      ${eyebrow ? html`<p class="lbl">${eyebrow}</p>` : ''}
      <h2 class="title">${title}</h2>
      ${limone('sec-head__lemon')}
      ${extra}
    </header>`;
}

/** Foto degli sposi (o d'esempio). */
export function photo(p, cls = 'photo', { eager = false } = {}) {
  if (!p?.src) return '';
  const crop = cropStyle(p.crop);
  return html`<img class="${cls}" src="${p.src}" alt="${p.alt || ''}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"${p.width ? html` width="${p.width}" height="${p.height}"` : ''}${crop ? html` style="${crop}"` : ''}>`;
}

/**
 * Illustrazione a olio fissa del template (sfondo CSS: il file sta negli asset del template).
 * Decorativa: il testo della sezione dice già tutto.
 */
export function art(name, cls = '') {
  return html`<div class="art art--${name} ${cls}" aria-hidden="true"></div>`;
}

/** Evento da aggiungere al calendario (letto da bindCalendarButtons). */
export function icsData({ title, start, durationMinutes = 120, location = '', filename = 'evento.ics' }) {
  return JSON.stringify({ title, start, durationMinutes, location, filename });
}

/** Bottoni "Apri in Maps" e "Calendario" di un luogo. */
export function placeActions(item, ctx, title, { light = false } = {}) {
  // Apri in Maps: la ricerca scritta a parte, altrimenti luogo e indirizzo della card.
  const maps = item.mapsQuery || [item.venue, item.address].filter(Boolean).join(', ');
  const ics = icsData({
    title,
    start: item.start,
    durationMinutes: item.durationMinutes ?? 120,
    location: [item.venue, item.address].filter(Boolean).join(', '),
  });
  if (!maps && !item.start) return '';
  return html`<div class="btn-row${light ? ' btn-row--light' : ''}">
    ${maps ? html`<a class="btn btn--solid" href="${mapsUrl(maps, item.placeId)}" target="_blank" rel="noopener">${icon('pin')}${ctx.t('actions.maps')}<span class="visually-hidden"> ${ctx.t('actions.newTab')}</span></a>` : ''}
    ${item.start ? html`<button type="button" class="btn btn--line" data-ics="${ics}">${icon('calendar')}${ctx.t('actions.calendar')}</button>` : ''}
  </div>`;
}

export { longNames };

/** I due nomi in elementi che madreperla/lib/fit.js sa ridurre (la "&" in mezzo resta com'è). */
export function nameSpans(couple, and = html` <span class="names__and">&amp;</span> `) {
  return html`<span class="names__one">${couple.partner1}</span>${and}<span class="names__two">${couple.partner2}</span>`;
}

/** Nomi in Bodoni corsivo, con la "&" piccola su una riga sua. */
export function names(couple, { tag = 'h1', cls = '' } = {}) {
  const long = longNames(couple) ? ' names--long' : '';
  const inner = nameSpans(couple);
  return tag === 'h1' ? html`<h1 class="names${long} ${cls}">${inner}</h1>` : html`<p class="names${long} ${cls}">${inner}</p>`;
}
