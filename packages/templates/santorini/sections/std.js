// Parti del solo Save the Date Santorini, dal prototipo approvato (santorini/prototipo-save-the-date.html,
// ramo delle demo): copertina sul mare con la data grande e il pulsante del calendario.
import { html } from '../../madreperla/lib/html.js';
import { icon } from '../lib/ornaments.js';

export const isStd = (ctx) => ctx.content.template === 'santorini-std';

export function renderStdCover(s, ctx, long) {
  const { couple, event } = ctx.content;
  const date = ctx.fmt.dateNumeric(event.start, ' ').split(' ').filter(Boolean);
  return html`<div class="cover__sea" aria-hidden="true"></div>
    <div class="cover cover--std">
      <p class="lbl cover__intro">${s.intro}</p>
      <h1 class="names${long}"><span class="names__one">${couple.partner1}</span> <span class="names__and">&amp;</span> <span class="names__two">${couple.partner2}</span></h1>
      <p class="visually-hidden">${ctx.fmt.dateLong(event.start)}</p>
      <p class="cover__date cover__weekday" aria-hidden="true">${ctx.fmt.dayName(event.start)}</p>
      <p class="cover__big" aria-hidden="true">${date.map((n) => html`<span>${n}</span>`)}</p>
      <p class="lbl cover__where">${event.place}</p>
      ${s.outro ? html`<p class="phrase cover__soon">${s.outro}</p>` : ''}
      <button type="button" class="btn cover__replay" data-replay>${icon('replay', 16, { strokeWidth: 1.8 })}${ctx.t('std.replay')}</button>
    </div>`;
}

export function stdCalendar(ctx) {
  const { couple, event } = ctx.content;
  const ics = JSON.stringify({
    title: event.calendarTitle || `${couple.partner1} & ${couple.partner2}`,
    start: event.start,
    durationMinutes: 480,
    location: event.place,
    description: `Save the Date. ${ctx.t('std.soon')}`,
    filename: 'save-the-date.ics',
  });
  return html`<div class="cd__calendar">
      <button type="button" class="btn btn--solid btn--block" data-ics="${ics}">${icon('calendar')}${ctx.t('std.calendar')}</button>
      <p class="cd__note">${ctx.t('std.calendarNote')}</p>
    </div>`;
}
