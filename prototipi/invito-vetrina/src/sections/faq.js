// FAQ: fisarmonica, la prima voce aperta.
import { html } from '../lib/html.js';
import { leaves } from '../lib/ornaments.js';

export const meta = { tone: 'light' };

let uid = 0;

export function render(s) {
  const base = `faq-${uid += 1}`;
  return html`
    <header class="sec-head">
      <p class="lbl" data-reveal>${s.eyebrow}</p>
      <h2 class="title-script" data-reveal>${s.title}</h2>
      <div data-reveal>${leaves()}</div>
    </header>
    <div class="faq" data-reveal>
      ${(s.items || []).map((it, i) => {
        const open = i === 0;
        return html`<div class="faq__item${open ? ' is-open' : ''}">
          <h3 class="faq__h">
            <button type="button" class="faq__q" aria-expanded="${open}" aria-controls="${base}-${i}" id="${base}-${i}-q">
              <span>${it.q}</span><span class="faq__pm" aria-hidden="true"></span>
            </button>
          </h3>
          <div class="faq__a" id="${base}-${i}" role="region" aria-labelledby="${base}-${i}-q"${open ? '' : ' hidden'}>
            <p>${it.a}</p>
          </div>
        </div>`;
      })}
    </div>`;
}

export function enhance(el) {
  el.querySelectorAll('.faq__q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq__item');
      const panel = item.querySelector('.faq__a');
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      item.classList.toggle('is-open', open);
    });
  });
}
