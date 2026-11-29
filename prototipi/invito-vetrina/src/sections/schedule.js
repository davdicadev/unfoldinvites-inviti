// Programma della giornata: testata a tenda e timeline con fiorellini.
import { html, raw } from '../lib/html.js';

export const meta = { tone: 'light' };

const CURTAIN = raw(`<svg class="schedule__curtain" viewBox="0 0 390 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
<defs><linearGradient id="cur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#EDE4D7"/><stop offset="0.3" stop-color="#F8F3EC"/><stop offset="0.6" stop-color="#E9DFD1"/><stop offset="1" stop-color="#F6F0E8"/></linearGradient></defs>
<path d="M0,0 H112 C104,60 92,120 70,170 C88,196 96,240 88,300 C60,250 30,230 0,224 Z" fill="url(#cur)"/>
<path d="M0,0 H112 C104,60 92,120 70,170 C88,196 96,240 88,300" fill="none" stroke="#D3C3AC" stroke-width="1"/>
<path d="M24,0 C26,70 30,140 42,190 M52,0 C54,60 56,120 58,170 M80,0 C78,50 74,110 66,160" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-opacity="0.9"/>
<path d="M26,0 C28,70 32,140 44,190 M54,0 C56,60 58,120 60,170" fill="none" stroke="#D3C3AC" stroke-width="0.8" stroke-opacity="0.7"/>
<path d="M390,0 H278 C286,60 298,120 320,170 C302,196 294,240 302,300 C330,250 360,230 390,224 Z" fill="url(#cur)"/>
<path d="M390,0 H278 C286,60 298,120 320,170 C302,196 294,240 302,300" fill="none" stroke="#D3C3AC" stroke-width="1"/>
<path d="M366,0 C364,70 360,140 348,190 M338,0 C336,60 334,120 332,170 M310,0 C312,50 316,110 324,160" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-opacity="0.9"/>
<path d="M364,0 C362,70 358,140 346,190 M336,0 C334,60 332,120 330,170" fill="none" stroke="#D3C3AC" stroke-width="0.8" stroke-opacity="0.7"/>
<path d="M60,168 C70,160 84,162 86,176 C80,184 66,184 60,168 Z M330,168 C320,160 306,162 304,176 C310,184 324,184 330,168 Z" fill="#E3D5C1" stroke="#C9B89F" stroke-width="0.8"/>
<path d="M0,0 H390 V26 C370,46 350,46 334,30 C316,48 292,48 276,30 C258,48 234,48 216,30 C204,44 186,44 174,30 C156,48 132,48 114,30 C98,48 74,48 56,30 C40,46 20,46 0,26 Z" fill="#F4EEE5" stroke="#D3C3AC" stroke-width="1"/>
<path d="M0,22 C20,40 40,40 56,26 C74,44 98,44 114,26 C132,44 156,44 174,26 C186,40 204,40 216,26 C234,44 258,44 276,26 C292,44 316,44 334,26 C350,40 370,40 390,22" fill="none" stroke="#FFFFFF" stroke-width="1.2"/>
</svg>`);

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
