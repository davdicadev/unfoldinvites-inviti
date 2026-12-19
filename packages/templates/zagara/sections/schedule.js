// Programma: una linea verticale con i limoni; accanto a ogni momento una piccola vignetta
// dipinta scelta dal titolo (anelli, calici, tavola, torta, ballo, fuochi).
import { html } from '../../madreperla/lib/html.js';
import { head } from './common.js';

export const meta = {};

const VIGNETTES = [
  ['anelli', /cerimon|ceremon|rito|chiesa|church|sì|vows|matrimon|wedding|زفاف|مراسم/i],
  ['calici', /aperitiv|cocktail|drink|brindisi|toast|welcome|benvenut|مشروب/i],
  ['torta', /torta|cake|dolc|dessert|كعك/i],
  ['ballo', /ball|danc|festa|party|music|dj|رقص/i],
  ['fuochi', /fuoch|firework|saluti|goodbye|fine|end|notte|night|ألعاب/i],
  ['tavola', /cena|pranzo|dinner|lunch|banchett|ricevim|reception|menù|menu|عشاء|غداء/i],
];

export function vignette(title, i) {
  const t = String(title ?? '');
  const hit = VIGNETTES.find(([, re]) => re.test(t));
  return hit ? hit[0] : VIGNETTES[i % VIGNETTES.length][0];
}

export function render(s) {
  const items = (s.items || []).filter(Boolean);
  if (!items.length) return '';
  return html`${head(s.subtitle, s.title)}
    <ol class="sched">
      ${items.map((it, i) => html`<li class="sched__item">
        <span class="sched__vig vig vig--${vignette(it.title, i)}" aria-hidden="true"></span>
        <span class="sched__line" aria-hidden="true"><i></i></span>
        <span class="sched__text">
          <span class="sched__time">${it.time}</span>
          <span class="sched__title">${it.title}</span>
          ${it.place ? html`<span class="sched__place">${it.place}</span>` : ''}
        </span>
      </li>`)}
    </ol>`;
}
