// Welcome party: card con testata Ardesia e lucine.
import { html, raw } from '../lib/html.js';
import { placeActions } from './ceremony.js';
import { bindCalendarButtons } from '../lib/links.js';

export const meta = { tone: 'light', glow: 'rose' };

const LIGHTS = raw(`<svg class="welcome__lights" viewBox="0 0 300 44" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 6 C50 30 100 30 150 12 C200 30 250 30 300 6" fill="none" stroke="#DCE2EC" stroke-opacity="0.55" stroke-width="0.9"/><g fill="#F4EEE6"><circle cx="30" cy="17" r="3"/><circle cx="62" cy="24" r="3"/><circle cx="96" cy="25" r="3"/><circle cx="128" cy="18" r="3"/><circle cx="172" cy="18" r="3"/><circle cx="204" cy="25" r="3"/><circle cx="238" cy="24" r="3"/><circle cx="270" cy="17" r="3"/></g></svg>`);

export function render(s, ctx, { dayDate = null } = {}) {
  const couple = ctx.content.couple;
  return html`<article class="welcome">
    <header class="welcome__head tone-dark">
      ${LIGHTS}
      <p class="lbl" data-reveal>${s.eyebrow}</p>
      <h2 class="title-script" data-reveal>${s.title}</h2>
    </header>
    <div class="welcome__body">
      <p class="welcome__lead" data-reveal>${s.lead}</p>
      <div class="rule" data-reveal></div>
      <p class="lbl" data-reveal>${ctx.t('welcome.when')}</p>
      <p class="welcome__value" data-reveal>${String(s.start).slice(0, 10) === dayDate
        ? ctx.t('welcome.timeOnly', { time: ctx.fmt.time(s.start) })
        : ctx.t('welcome.timeLine', { day: ctx.fmt.dayMonth(s.start), time: ctx.fmt.time(s.start) })}</p>
      <p class="lbl welcome__gap" data-reveal>${ctx.t('welcome.where')}</p>
      <p class="welcome__value" data-reveal>${s.venue}</p>
      <p class="welcome__address" data-reveal>${s.address}</p>
      <div class="welcome__actions">${placeActions(s, ctx, [s.title, `${couple.partner1} e ${couple.partner2}`].filter(Boolean).join(' · '))}</div>
    </div>
  </article>`;
}

export function enhance(el) {
  bindCalendarButtons(el);
}
