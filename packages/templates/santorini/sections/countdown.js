// Conto alla rovescia: quattro riquadri, il villaggio con le cupole, la data.
import { html } from '../../madreperla/lib/html.js';
import { digits, initialParts, startCountdown, valueFor } from '../../madreperla/lib/countdown.js';
import { bindCalendarButtons } from '../../madreperla/lib/links.js';
import { ornament } from '../lib/ornaments.js';
import { isStd, stdCalendar } from './std.js';

export const meta = {};

const UNITS = [['days', 'countdown.days'], ['hours', 'countdown.hours'], ['minutes', 'countdown.minutes'], ['seconds', 'countdown.seconds']];

export function render(s, ctx) {
  const { event } = ctx.content;
  const p = initialParts(event.start);
  return html`<header class="sec-head">
      <p class="lbl">${s.eyebrow}</p>
      <h2 class="title cd__title">${p.done ? s.doneMessage : s.title}</h2>
    </header>
    ${p.done ? '' : html`<div class="cd__grid" role="timer" aria-label="${ctx.t('countdown.label', p)}">
      ${UNITS.map(([u, k]) => html`<div class="cd__cell">
        <div class="cd__box" data-cd-unit="${u}" aria-hidden="true">${digits(valueFor(u, p))}</div>
        <span class="cd__unit" aria-hidden="true">${ctx.t(k)}</span>
      </div>`)}
    </div>
    <p class="phrase cd__after">${s.after}</p>`}
    ${ornament('villaggio', 230, 190, 'cd__village')}
    <p class="lbl cd__when">${ctx.t('countdown.timeLine', { date: ctx.fmt.dateLong(event.start), time: ctx.fmt.time(event.start) })}</p>
    ${isStd(ctx) && !p.done ? stdCalendar(ctx) : ''}`;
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
      el.querySelector('.cd__title').textContent = s.doneMessage;
    },
  });
}
