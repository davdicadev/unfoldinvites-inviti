// Come arrivare: il traghetto dipinto, poi un elenco con icone cobalto, testo e link a Maps.
import { html } from '../../madreperla/lib/html.js';
import { mapsUrl } from '../../madreperla/lib/links.js';
import { icon } from '../lib/ornaments.js';
import { art, head } from './common.js';
import { travelIcon } from '../../core/icons.js';

export const meta = {};


export function render(s, ctx) {
  const items = (s.items || []).filter(Boolean);
  if (!items.length) return '';
  return html`${head(s.eyebrow, s.title)}
    ${art('traghetto', 'travel__art')}
    <ul class="travel">
      ${items.map((it) => {
        const ic = travelIcon(it.icon);
        return html`<li class="travel__item">
          <span class="travel__ic" aria-hidden="true">${icon(ic, 20)}</span>
          <div class="travel__body">
            ${ic === 'none' ? '' : html`<p class="lbl travel__lbl">${ctx.t(`travel.${ic}`)}</p>`}
            <h3 class="travel__title">${it.title}</h3>
            ${it.text ? html`<p class="travel__text">${it.text}</p>` : ''}
            ${it.mapsQuery ? html`<a class="link-arrow" href="${mapsUrl(it.mapsQuery, it.placeId)}" target="_blank" rel="noopener">${ctx.t('actions.maps')}${icon('arrow', 16)}<span class="visually-hidden"> ${ctx.t('actions.newTab')}</span></a>` : ''}
          </div>
        </li>`;
      })}
    </ul>`;
}
