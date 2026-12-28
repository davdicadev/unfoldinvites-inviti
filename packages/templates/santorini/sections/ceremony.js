// Cerimonia e ricevimento: una scheda Sabbia per ogni momento, con Maps e calendario.
import { html, lines } from '../../madreperla/lib/html.js';
import { mapsUrl, bindCalendarButtons } from '../../madreperla/lib/links.js';
import { icon, ornament } from '../lib/ornaments.js';

export const meta = {};

export function placeActions(item, ctx, title) {
  // Apri in Maps: la ricerca scritta a parte, altrimenti luogo e indirizzo della card.
  const maps = item.mapsQuery || [item.venue, item.address].filter(Boolean).join(', ');
  const ics = JSON.stringify({
    title,
    start: item.start,
    durationMinutes: item.durationMinutes ?? 120,
    location: [item.venue, item.address].filter(Boolean).join(', '),
    filename: 'evento.ics',
  });
  return html`<div class="btn-row">
    ${maps ? html`<a class="btn btn--line" href="${mapsUrl(maps, item.placeId)}" target="_blank" rel="noopener">${icon('pin')}${ctx.t('actions.maps')}<span class="visually-hidden"> ${ctx.t('actions.newTab')}</span></a>` : ''}
    ${item.start ? html`<button type="button" class="btn btn--solid" data-ics="${ics}">${icon('calendar')}${ctx.t('actions.calendar')}</button>` : ''}
  </div>`;
}

export function render(s, ctx) {
  const couple = ctx.content.couple;
  return html`<header class="sec-head">
      <p class="lbl">${s.eyebrow}</p>
      <h2 class="title">${s.title}</h2>
    </header>
    <div class="cards">
      ${(s.events || []).map((ev, i) => html`<article class="card place">
        ${ornament(i === 0 ? 'chiesa' : 'calici', 64, 44, 'place__icon')}
        <h3 class="lbl place__when">${ctx.t('ceremony.timeLine', { label: ev.label, time: ctx.fmt.time(ev.start) })}</h3>
        <p class="place__venue">${ev.venue}</p>
        ${ev.address ? html`<p class="place__address">${lines(ev.address)}</p>` : ''}
        ${placeActions(ev, ctx, [ev.label, `${couple.partner1} e ${couple.partner2}`].filter(Boolean).join(' · '))}
      </article>`)}
    </div>`;
}

export function enhance(el) {
  bindCalendarButtons(el);
}
