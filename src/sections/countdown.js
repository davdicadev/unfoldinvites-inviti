// Countdown: sezione su Ardesia con 4 medaglioni perla.
import { html } from '../lib/html.js';
import { roseLine, icon } from '../lib/ornaments.js';
import { digits, initialParts, startCountdown, valueFor } from '../lib/countdown.js';
import { bindCalendarButtons } from '../lib/links.js';

export const meta = { tone: 'dark' };

const UNITS = [
  ['days', 'countdown.days'],
  ['hours', 'countdown.hours'],
  ['minutes', 'countdown.minutes'],
  ['seconds', 'countdown.seconds'],
];

function medals(p, ctx) {
  return html`<div class="cd__grid" role="timer" aria-label="${ctx.t('countdown.label', p)}">
    ${UNITS.map(([u, k]) => html`<div class="cd__cell" data-reveal>
      <div class="cd__medal" data-cd-unit="${u}" aria-hidden="true">${digits(valueFor(u, p))}</div>
      <p class="cd__unit" aria-hidden="true">${ctx.t(k)}</p>
    </div>`)}
  </div>`;
}

export function render(s, ctx) {
  const { event } = ctx.content;
  const p = initialParts(event.start);
  const ics = JSON.stringify({
    title: event.calendarTitle,
    start: event.start,
    durationMinutes: 480,
    location: event.place,
    filename: 'salva-la-data.ics',
  });
  return html`
    <div class="cd__border" aria-hidden="true">
      ${roseLine('cd__rose cd__rose--tl')}
      ${roseLine('cd__rose cd__rose--tr', 'scale(-1,1)')}
      ${roseLine('cd__rose cd__rose--bl', 'scale(1,-1)')}
      ${roseLine('cd__rose cd__rose--br', 'scale(-1,-1)')}
    </div>
    <div class="cd__inner">
      <p class="lbl lbl--wide" data-reveal>${s.eyebrow}</p>
      <h2 class="title-script cd__title" data-reveal>${p.done ? s.doneMessage : s.title}</h2>
      ${p.done ? '' : medals(p, ctx)}
      <p class="cd__after" data-reveal>${s.after}</p>
      <p class="cd__when" data-reveal>${ctx.t('countdown.timeLine', { date: ctx.fmt.dateLong(event.start), time: ctx.fmt.time(event.start) })}</p>
      <button type="button" class="btn btn--caps cd__save" data-ics="${ics}" data-reveal>${icon('calendar')}${ctx.t('actions.saveDate')}</button>
    </div>`;
}

export function enhance(el, s, ctx) {
  bindCalendarButtons(el);
  const grid = el.querySelector('.cd__grid');
  if (!grid) return;
  startCountdown(grid, ctx.content.event.start, {
    onMinute: (p) => grid.setAttribute('aria-label', ctx.t('countdown.label', p)),
    onDigitChange: ctx.onDigitChange,
    onDone: () => {
      grid.remove();
      el.querySelector('.cd__title').textContent = s.doneMessage;
    },
  });
}
