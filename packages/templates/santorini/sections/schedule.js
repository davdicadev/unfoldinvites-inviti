// Programma della giornata, dentro una cornice di rami d'ulivo.
import { html } from '../../madreperla/lib/html.js';
import { scheduleFrame } from '../lib/ornaments.js';

export const meta = {};

export function render(s) {
  return html`<header class="sec-head">
      ${s.subtitle ? html`<p class="lbl">${s.subtitle}</p>` : ''}
      <h2 class="title">${s.title}</h2>
    </header>
    <div class="sched">
      ${scheduleFrame()}
      <ol class="sched__list">
        ${(s.items || []).map((it) => html`<li class="sched__item">
          <span class="lbl sched__time">${it.time}</span>
          <span class="sched__title">${it.title}</span>
          ${it.place ? html`<span class="sched__place">${it.place}</span>` : ''}
        </li>`)}
      </ol>
    </div>`;
}
