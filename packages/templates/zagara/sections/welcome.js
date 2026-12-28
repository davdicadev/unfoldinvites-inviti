// La sera prima: sezione cobalto scuro con la terrazza di sera, data, luogo e bottoni chiari.
import { html, lines } from '../../madreperla/lib/html.js';
import { bindCalendarButtons } from '../../madreperla/lib/links.js';
import { art, head, placeActions } from './common.js';

export const meta = { tone: 'dark' };

export function render(s, ctx) {
  const { couple } = ctx.content;
  return html`${head(s.eyebrow, s.title)}
    ${art('terrazza-sera', 'welcome__art')}
    ${s.start ? html`<p class="welcome__date">${ctx.t('welcome.timeLine', { day: ctx.fmt.dayMonth(s.start), time: ctx.fmt.time(s.start) })}</p>` : ''}
    ${s.venue ? html`<p class="welcome__venue">${s.venue}</p>` : ''}
    ${s.address ? html`<p class="welcome__address">${lines(s.address)}</p>` : ''}
    ${s.lead ? html`<p class="body welcome__lead">${s.lead}</p>` : ''}
    ${placeActions(s, ctx, [s.title, `${couple.partner1} & ${couple.partner2}`].filter(Boolean).join(' · '), { light: true })}`;
}

export function enhance(el) {
  bindCalendarButtons(el);
}
