// Galleria: da 3 a 12 foto. Una grande, poi griglia a 2 colonne.
// Oltre 6 foto: si vedono le prime 4 e una tessera "+N" sopra la quinta.
// Toccando una foto si apre il visore a tutto schermo; "Vedi tutte" parte dalla prima.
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
      <button type="button" class="gal__btn gal__btn--more" data-index="0" aria-label="${ctx.t('gallery.moreLabel', { total })}">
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
    <dialog class="lightbox" aria-label="${s.title}" aria-roledescription="carosello">
      <div class="lightbox__viewport">
        <div class="lightbox__track">
          ${photos.map((p, i) => html`<figure class="lightbox__slide" aria-roledescription="foto" aria-label="${ctx.t('gallery.counter', { n: i + 1, total })}">
            <img class="lightbox__img" data-src="${p.src}" alt="${p.alt || ''}"${p.width ? html` width="${p.width}" height="${p.height}"` : ''} decoding="async" draggable="false">
          </figure>`)}
        </div>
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

// Visore a carosello: la foto segue il dito; oltre il 18% della larghezza
// (o con uno swipe veloce) passa alla successiva, altrimenti torna al suo posto.
export function enhance(el, s, ctx) {
  const photos = s.photos || [];
  const dlg = el.querySelector('.lightbox');
  if (!dlg || typeof dlg.showModal !== 'function' || !photos.length) return;
  const viewport = dlg.querySelector('.lightbox__viewport');
  const track = dlg.querySelector('.lightbox__track');
  const slides = [...dlg.querySelectorAll('.lightbox__slide')];
  const caption = dlg.querySelector('.lightbox__caption');
  const count = dlg.querySelector('.lightbox__count');
  const rtl = () => document.dir === 'rtl';
  const sign = () => (rtl() ? 1 : -1);
  let index = 0;
  let opener = null;

  // Carica solo la foto corrente e le vicine
  const load = (i) => {
    const img = slides[i]?.querySelector('img');
    if (img && !img.src) img.src = img.dataset.src;
  };

  const place = (offsetPx = 0, animated = false) => {
    const x = sign() * index * 100;
    track.style.transition = animated && !ctx.reducedMotion ? 'transform 320ms cubic-bezier(.22,1,.36,1)' : 'none';
    track.style.transform = `translate3d(calc(${x}% + ${offsetPx}px), 0, 0)`;
  };

  const show = (i, animated = true) => {
    const total = photos.length;
    index = Math.max(0, Math.min(total - 1, i));
    [index - 1, index, index + 1].forEach(load);
    place(0, animated);
    slides.forEach((sl, k) => sl.setAttribute('aria-hidden', String(k !== index)));
    caption.textContent = photos[index].alt || '';
    count.textContent = ctx.t('gallery.counter', { n: index + 1, total });
    dlg.querySelector('[data-lb="prev"]').disabled = index === 0;
    dlg.querySelector('[data-lb="next"]').disabled = index === total - 1;
  };

  el.querySelectorAll('.gal__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      opener = btn;
      show(Number(btn.dataset.index), false);
      dlg.showModal();
      dlg.querySelector('.lightbox__close').focus();
    });
  });
  dlg.addEventListener('click', (e) => {
    const action = e.target.closest('[data-lb]')?.dataset.lb;
    if (action === 'prev') show(index - 1);
    else if (action === 'next') show(index + 1);
    else if (action === 'close') dlg.close();
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index + (rtl() ? 1 : -1));
    if (e.key === 'ArrowRight') show(index + (rtl() ? -1 : 1));
  });
  dlg.addEventListener('close', () => opener?.focus());

  // Swipe: trascinamento orizzontale (lo scorrimento verticale resta al browser)
  let start = null;
  viewport.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, dragging: false };
  });
  viewport.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!start.dragging) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
      start.dragging = true;
      viewport.setPointerCapture?.(e.pointerId);
    }
    // Resistenza ai bordi (prima e ultima foto)
    const atEdge = (dx > 0 && index === 0 && !rtl()) || (dx < 0 && index === photos.length - 1 && !rtl());
    place(atEdge ? dx * 0.35 : dx);
  });
  const end = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const fast = Math.abs(dx) / Math.max(1, performance.now() - start.t) > 0.5;
    const far = Math.abs(dx) > viewport.clientWidth * 0.18;
    if (start.dragging && (far || (fast && Math.abs(dx) > 20))) {
      const forward = dx < 0 ? !rtl() : rtl();
      show(index + (forward ? 1 : -1));
    } else {
      place(0, true);
    }
    start = null;
  };
  viewport.addEventListener('pointerup', end);
  viewport.addEventListener('pointercancel', end);
}
