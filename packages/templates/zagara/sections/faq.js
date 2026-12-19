// Domande frequenti: fisarmonica con filetti sabbia e + che diventa −.
// Apertura e chiusura sono quelle di Madreperla (stessi agganci di classe).
import { html } from '../../madreperla/lib/html.js';
import { enhance as madreperlaEnhance } from '../../madreperla/sections/faq.js';
import { head } from './common.js';

export const meta = {};

let uid = 0;

export function render(s) {
  const items = (s.items || []).filter(Boolean);
  if (!items.length) return '';
  const base = `faq-${uid += 1}`;
  return html`${head(s.eyebrow, s.title)}
    <div class="faq">
      ${items.map((it, i) => html`<div class="faq__item">
        <h3 class="faq__h">
          <button type="button" class="faq__q" aria-expanded="false" aria-controls="${base}-${i}" id="${base}-${i}-q">
            <span>${it.q}</span><span class="faq__pm" aria-hidden="true"></span>
          </button>
        </h3>
        <div class="faq__a" id="${base}-${i}" role="region" aria-labelledby="${base}-${i}-q" hidden><p>${it.a}</p></div>
      </div>`)}
    </div>`;
}

export const enhance = madreperlaEnhance;
