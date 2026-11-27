// Galleria: da 3 a 12 foto. Una grande, poi griglia a 2 colonne.
// Oltre 6 foto: si vedono le prime 4 e una tessera "+N" sopra la quinta.
// Toccando una foto si apre il visore a tutto schermo.
import { html } from '../lib/html.js';
import { icon } from '../lib/ornaments.js';
import { photo } from './story.js';

export const meta = { tone: 'light', glow: 'rose' };

const VISIBLE_WHEN_MANY = 4;

export function layout(n) {
  if (n > 6) return { shown: VISIBLE_WHEN_MANY, more: n - VISIBLE_WHEN_MANY };
  return { shown: n, more: 0 };
}

export function render(s, ctx) {
  const photos = s.photos || [];
  const total = photos.length;
  if (!total) return '';
  const { shown, more } = layout(total);
  const rest = shown - 1;
  const tiles = photos.slice(0, shown).map((p, i) => {
    // La prima è grande; se le altre sono dispari, anche l'ultima occupa 2 colonne.
    const wide = i === 0 || (!more && rest % 2 === 1 && i === shown - 1);
    return html`<li class="gal__tile${wide ? ' gal__tile--wide' : ''}">
      <button type="button" class="gal__btn" data-index="${i}" aria-label="${ctx.t('gallery.open', { n: i + 1, total })}">${photo({ ...p, alt: '' })}</button>
    </li>`;
  });
  if (more) {
    const p = photos[shown];
    tiles.push(html`<li class="gal__tile">
      <button type="button" class="gal__btn gal__btn--more" data-index="${shown}" aria-label="${ctx.t('gallery.moreLabel', { total })}">
        ${photo({ ...p, alt: '' })}
        <span class="gal__more" aria-hidden="true"><span class="gal__more-num">+${more}</span><span class="gal__more-txt">${ctx.t('gallery.more')}</span></span>
      </button>
    </li>`);
  }
  return html`
    <header class="sec-head">
      <p class="lbl" data-reveal>${s.eyebrow}</p>
      <h2 class="title-script" data-reveal>${s.title}</h2>
      <p class="phrase gal__hint" data-reveal>${ctx.t('gallery.hint')}</p>
    </header>
    <ul class="gal" data-reveal>${tiles}</ul>
    <dialog class="lightbox" aria-label="${s.title}">
      <div class="lightbox__stage">
        <img class="lightbox__img" alt="">
      </div>
      <p class="lightbox__caption" aria-live="polite"></p>
      <div class="lightbox__bar">
        <button type="button" class="lightbox__btn" data-lb="prev" aria-label="${ctx.t('gallery.prev')}">${icon('prev', 22)}</button>
        <span class="lightbox__count"></span>
        <button type="button" class="lightbox__btn" data-lb="next" aria-label="${ctx.t('gallery.next')}">${icon('next', 22)}</button>
      </div>
      <button type="button" class="lightbox__btn lightbox__close" data-lb="close" aria-label="${ctx.t('gallery.close')}">${icon('close', 22)}</button>
    </dialog>`;
}

export function enhance(el, s, ctx) {
  const photos = s.photos || [];
  const dlg = el.querySelector('.lightbox');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const img = dlg.querySelector('.lightbox__img');
  const caption = dlg.querySelector('.lightbox__caption');
  const count = dlg.querySelector('.lightbox__count');
  let index = 0;
  let opener = null;

  const show = (i) => {
    index = (i + photos.length) % photos.length;
    const p = photos[index];
    img.src = p.src;
    img.alt = p.alt || '';
    caption.textContent = p.alt || '';
    count.textContent = ctx.t('gallery.counter', { n: index + 1, total: photos.length });
  };

  el.querySelectorAll('.gal__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      opener = btn;
      show(Number(btn.dataset.index));
      dlg.showModal();
    });
  });
  dlg.addEventListener('click', (e) => {
    const action = e.target.closest('[data-lb]')?.dataset.lb;
    if (action === 'prev') show(index - 1);
    else if (action === 'next') show(index + 1);
    else if (action === 'close' || e.target === dlg) dlg.close();
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index + (document.dir === 'rtl' ? 1 : -1));
    if (e.key === 'ArrowRight') show(index + (document.dir === 'rtl' ? -1 : 1));
  });
  dlg.addEventListener('close', () => opener?.focus());

  // Swipe orizzontale
  let x0 = null;
  dlg.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  dlg.addEventListener('pointerup', (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
  });
}
