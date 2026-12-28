// Welcome party: festone di luci, testo e scheda con luogo e ora.
import { html, lines } from '../../madreperla/lib/html.js';
import { bindCalendarButtons } from '../../madreperla/lib/links.js';
import { LIGHTS } from '../lib/ornaments.js';
import { placeActions } from './ceremony.js';

export const meta = {};

export function render(s, ctx) {
  const couple = ctx.content.couple;
  return html`${LIGHTS}
    <header class="sec-head">
      <p class="lbl">${s.eyebrow}</p>
      <h2 class="title">${s.title}</h2>
      ${s.lead ? html`<p class="body welcome__lead">${s.lead}</p>` : ''}
    </header>
    <div class="cards">
      <article class="card place">
        ${s.start ? html`<p class="lbl place__when">${ctx.t('welcome.timeLine', { day: ctx.fmt.dayMonth(s.start), time: ctx.fmt.time(s.start) })}</p>` : ''}
        <p class="place__venue">${s.venue}</p>
        ${s.address ? html`<p class="place__address">${lines(s.address)}</p>` : ''}
        ${placeActions(s, ctx, [s.title, `${couple.partner1} e ${couple.partner2}`].filter(Boolean).join(' · '))}
      </article>
    </div>`;
}

export function enhance(el) {
  bindCalendarButtons(el);
}
