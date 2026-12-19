// Viaggio e alloggi: schede Sabbia con etichetta (dall'icona scelta), titolo, testo e link a Maps.
import { html } from '../../madreperla/lib/html.js';
import { mapsUrl } from '../../madreperla/lib/links.js';
import { icon } from '../lib/ornaments.js';

export const meta = {};

const ICONS = new Set(['bed', 'car', 'star', 'pin', 'calendar']);

export function render(s, ctx) {
  return html`<header class="sec-head">
      <p class="lbl">${s.eyebrow}</p>
      <h2 class="title">${s.title}</h2>
    </header>
    <div class="cards">
      ${(s.items || []).map((it) => {
        const ic = ICONS.has(it.icon) ? it.icon : 'star';
        return html`<article class="card travel">
          <p class="lbl travel__lbl">${icon(ic, 16)}${ctx.t(`travel.${ic}`)}</p>
          <h3 class="travel__title">${it.title}</h3>
          <p class="body travel__text">${it.text}</p>
          ${it.mapsQuery ? html`<a class="link-arrow" href="${mapsUrl(it.mapsQuery)}" target="_blank" rel="noopener">${ctx.t('actions.maps')}${icon('arrow', 16)}<span class="visually-hidden"> ${ctx.t('actions.newTab')}</span></a>` : ''}
        </article>`;
      })}
    </div>`;
}
