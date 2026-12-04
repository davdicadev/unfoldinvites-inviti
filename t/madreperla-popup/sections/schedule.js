// Programma della giornata: testata a sipario e timeline con fiorellini.
import { html, raw } from '../lib/html.js';

export const meta = { tone: 'light' };

// Sipario: due drappi di seta (lo stesso, specchiato: la luce viene dall'alto) e la mantovana smerlata.
const CURTAIN = raw(`<div class="schedule__curtain" aria-hidden="true"><span class="curtain__drape"></span><span class="curtain__drape curtain__drape--r"></span><span class="curtain__valance"></span></div>`);

function flower(last) {
  return raw(last
    ? '<svg class="tl__flower" width="18" height="18" aria-hidden="true" focusable="false"><use href="#o-flower5" fill="#3E4E6B" stroke="#3E4E6B" stroke-width="0.9"/><circle cx="9" cy="9" r="2" fill="#F4EEE6"/></svg>'
    : '<svg class="tl__flower" width="18" height="18" aria-hidden="true" focusable="false"><use href="#o-flower5" fill="#F3ECE2" stroke="#B9A688" stroke-width="0.9"/><circle cx="9" cy="9" r="2" fill="#C9B89F"/></svg>');
}

export function render(s, ctx) {
  const items = s.items || [];
  return html`
    ${CURTAIN}
    <header class="sec-head schedule__head">
      <p class="lbl" data-reveal>${ctx.fmt.dayMonth(ctx.content.event.start)}</p>
      <h2 class="title-script" data-reveal>${s.title}</h2>
      ${s.subtitle ? html`<p class="phrase" data-reveal>${s.subtitle}</p>` : ''}
    </header>
    <ol class="tl">
      ${items.map((it, i) => html`<li class="tl__item" data-reveal>
        <span class="tl__time">${it.time}</span>
        <span class="tl__mark">${flower(i === items.length - 1)}</span>
        <span class="tl__text"><span class="tl__title">${it.title}</span>${it.place ? html`<span class="tl__place">${it.place}</span>` : ''}</span>
      </li>`)}
    </ol>`;
}
