// La nostra storia: foto ovale in cornice perla, testo, due foto ad arco.
import { cropStyle } from '../../core/photo.js';
import { html } from '../lib/html.js';
import { leaves } from '../lib/ornaments.js';

export const meta = { tone: 'light' };

export function photo(p, cls = 'photo', { eager = false } = {}) {
  if (!p?.src) return html`<span class="${cls} photo--empty" aria-hidden="true"></span>`;
  const crop = cropStyle(p.crop);
  return html`<img class="${cls}" src="${p.src}" alt="${p.alt || ''}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"${crop ? html` style="${crop}"` : ''}>`;
}

export function render(s) {
  const [main, ...more] = s.photos || [];
  return html`
    ${main ? html`<div class="story__oval" data-reveal><div class="story__oval-inner">${photo(main)}</div></div>` : ''}
    <header class="sec-head story__head">
      <p class="lbl" data-reveal>${s.eyebrow}</p>
      <h2 class="title-script" data-reveal>${s.title}</h2>
      <div data-reveal>${leaves()}</div>
    </header>
    <p class="story__text" data-reveal>${s.text}</p>
    ${more.length ? html`<div class="story__pair" data-reveal>${more.slice(0, 2).map((p) => html`<div class="story__arch">${photo(p)}</div>`)}</div>` : ''}`;
}
