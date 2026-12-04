// Pezzi comuni alle sezioni di Zagara: intestazione, foto, illustrazioni, bottoni dei luoghi.
import { html } from '../../madreperla/lib/html.js';
import { mapsUrl } from '../../madreperla/lib/links.js';
import { icon, limone } from '../lib/ornaments.js';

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
  return html`<img class="${cls}" src="${p.src}" alt="${p.alt || ''}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"${p.width ? html` width="${p.width}" height="${p.height}"` : ''}>`;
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
  const ics = icsData({
    title,
    start: item.start,
    durationMinutes: item.durationMinutes ?? 120,
    location: [item.venue, item.address].filter(Boolean).join(', '),
  });
  if (!item.mapsQuery && !item.start) return '';
  return html`<div class="btn-row${light ? ' btn-row--light' : ''}">
    ${item.mapsQuery ? html`<a class="btn btn--solid" href="${mapsUrl(item.mapsQuery)}" target="_blank" rel="noopener">${icon('pin')}${ctx.t('actions.maps')}<span class="visually-hidden"> ${ctx.t('actions.newTab')}</span></a>` : ''}
    ${item.start ? html`<button type="button" class="btn btn--line" data-ics="${ics}">${icon('calendar')}${ctx.t('actions.calendar')}</button>` : ''}
  </div>`;
}

/** Nomi lunghi (oltre 10 lettere): corpo più piccolo. */
export function longNames(couple) {
  return [couple.partner1, couple.partner2].some((n) => String(n ?? '').length > 10);
}

/** Nomi in Bodoni corsivo, con la "&" piccola su una riga sua. */
export function names(couple, { tag = 'h1', cls = '' } = {}) {
  const long = longNames(couple) ? ' names--long' : '';
  const inner = html`<span class="names__one">${couple.partner1}</span> <span class="names__and">&amp;</span> <span class="names__two">${couple.partner2}</span>`;
  return tag === 'h1' ? html`<h1 class="names${long} ${cls}">${inner}</h1>` : html`<p class="names${long} ${cls}">${inner}</p>`;
}
