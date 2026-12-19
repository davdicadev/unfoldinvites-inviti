// Viaggio e alloggi: illustrazione della villa a linea e tre righe con icona.
import { html, raw } from '../lib/html.js';
import { icon } from '../lib/ornaments.js';
import { mapsUrl } from '../lib/links.js';

export const meta = { tone: 'light' };

const VILLA = raw(`<svg class="travel__villa" width="220" height="96" viewBox="0 0 220 96" aria-hidden="true" focusable="false">
<g fill="none" stroke="#8A9AB3" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
<path d="M10 86 H210"/><path d="M40 86 V40 H180 V86"/><path d="M34 40 H186 L176 30 H44 Z"/><path d="M80 30 V20 H140 V30"/><path d="M76 20 H144"/><path d="M104 20 C104 10 116 10 116 20"/>
<path d="M54 52 h12 v14 h-12z M78 52 h12 v14 h-12z M130 52 h12 v14 h-12z M154 52 h12 v14 h-12z"/>
<path d="M102 86 V60 C102 52 118 52 118 60 V86"/>
<path d="M18 86 C14 70 16 54 22 42 C28 54 30 70 26 86"/><path d="M198 86 C194 70 196 54 202 42 C208 54 210 70 206 86"/>
<path d="M30 92 h40 M150 92 h40" stroke-opacity="0.5"/></g></svg>`);

const ICONS = new Set(['bed', 'car', 'star', 'pin', 'calendar']);

export function render(s, ctx) {
  return html`
    <div data-reveal>${VILLA}</div>
    <header class="sec-head travel__head">
      <p class="lbl" data-reveal>${s.eyebrow}</p>
      <h2 class="title-script" data-reveal>${s.title}</h2>
    </header>
    <ul class="travel__list">
      ${(s.items || []).map((it) => html`<li class="travel__row" data-reveal>
        <span class="travel__ic">${icon(ICONS.has(it.icon) ? it.icon : 'star', 18)}</span>
        <div>
          <h3 class="travel__title">${it.title}</h3>
          <p class="travel__text">${it.text}</p>
          ${it.mapsQuery ? html`<a class="btn btn--caps travel__btn" href="${mapsUrl(it.mapsQuery)}" target="_blank" rel="noopener">${icon('pin', 15)}${ctx.t('actions.maps')}<span class="visually-hidden"> ${ctx.t('actions.newTab')}</span></a>` : ''}
        </div>
      </li>`)}
    </ul>`;
}
