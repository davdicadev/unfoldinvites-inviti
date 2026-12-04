// Conto alla rovescia: pannello cobalto dentro una cornice di maioliche,
// quattro cerchi bordati di limone, la data e il bottone del calendario.
import { html } from '../../madreperla/lib/html.js';
import { bindCalendarButtons } from '../../madreperla/lib/links.js';
import { digits, initialParts, startCountdown, valueFor } from '../../madreperla/lib/countdown.js';
import { icon } from '../lib/ornaments.js';
import { icsData } from './common.js';

export const meta = { band: false };

const UNITS = [['days', 'countdown.days'], ['hours', 'countdown.hours'], ['minutes', 'countdown.minutes'], ['seconds', 'countdown.seconds']];

export function render(s, ctx) {
  const { event, couple } = ctx.content;
  const p = initialParts(event.start);
  const ics = icsData({ title: event.calendarTitle || `${couple.partner1} & ${couple.partner2}`, start: event.start, durationMinutes: 480, location: event.place, filename: 'matrimonio.ics' });
  return html`<div class="cd tone-dark">
      ${s.eyebrow ? html`<p class="lbl cd__lbl">${s.eyebrow}</p>` : ''}
      <h2 class="title cd__title">${p.done ? s.doneMessage : s.title}</h2>
      ${p.done ? '' : html`<div class="cd__grid" role="timer" aria-label="${ctx.t('countdown.label', p)}">
        ${UNITS.map(([u, k]) => html`<div class="cd__cell">
          <div class="cd__ring"><span class="cd__num" data-cd-unit="${u}" aria-hidden="true">${digits(valueFor(u, p))}</span></div>
          <span class="cd__unit" aria-hidden="true">${ctx.t(k)}</span>
        </div>`)}
      </div>
      ${s.after ? html`<p class="cd__after">${s.after}</p>` : ''}`}
      <p class="cd__when">${ctx.t('countdown.timeLine', { date: ctx.fmt.dateLong(event.start), time: ctx.fmt.time(event.start) })}</p>
      ${p.done ? '' : html`<button type="button" class="btn btn--cream cd__cal" data-ics="${ics}">${icon('calendar')}${ctx.t('actions.addCalendar')}</button>`}
    </div>`;
}

export function enhance(el, s, ctx) {
  bindCalendarButtons(el);
  const grid = el.querySelector('.cd__grid');
  if (!grid) return;
  startCountdown(grid, ctx.content.event.start, {
    onMinute: (p) => grid.setAttribute('aria-label', ctx.t('countdown.label', p)),
    onDone: () => {
      grid.remove();
      el.querySelector('.cd__after')?.remove();
      el.querySelector('.cd__cal')?.remove();
      el.querySelector('.cd__title').textContent = s.doneMessage;
    },
  });
}
