// Cerimonia e ricevimento: una card per ogni momento.
import { html } from '../lib/html.js';
import { leaves, icon } from '../lib/ornaments.js';
import { mapsUrl, bindCalendarButtons } from '../lib/links.js';

export const meta = { tone: 'light' };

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
  return html`<div class="btn-row" data-reveal>
    ${maps
      ? html`<a class="btn" href="${mapsUrl(maps, item.placeId)}" target="_blank" rel="noopener">${icon('pin')}${ctx.t('actions.maps')}<span class="visually-hidden"> ${ctx.t('actions.newTab')}</span></a>`
      : ''}
    ${item.start ? html`<button type="button" class="btn btn--soft" data-ics="${ics}">${icon('calendar')}${ctx.t('actions.calendar')}</button>` : ''}
  </div>`;
}

export function render(s, ctx) {
  const couple = ctx.content.couple;
  return html`
    <header class="sec-head">
      <p class="lbl" data-reveal>${s.eyebrow}</p>
      <h2 class="title-script" data-reveal>${s.title}</h2>
      <div data-reveal>${leaves()}</div>
    </header>
    <div class="place-list">
      ${(s.events || []).map((ev) => html`<article class="card place">
        <h3 class="lbl" data-reveal>${ev.label}</h3>
        <p class="place__time" data-reveal>${ctx.fmt.time(ev.start)}</p>
        <p class="place__venue" data-reveal>${ev.venue}</p>
        <p class="place__address" data-reveal>${ev.address}</p>
        ${placeActions(ev, ctx, [ev.label, `${couple.partner1} e ${couple.partner2}`].filter(Boolean).join(' · '))}
      </article>`)}
    </div>`;
}

export function enhance(el) {
  bindCalendarButtons(el);
}
