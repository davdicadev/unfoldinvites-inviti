// Galleria: due colonne a mosaico (le foto tengono le loro proporzioni), "Vedi tutte le N foto"
// oltre le prime sei; il visore scuro (swipe, tasti, caricamento pigro) è quello di Madreperla.
import { html } from '../../madreperla/lib/html.js';
import { enhance as madreperlaEnhance } from '../../madreperla/sections/gallery.js';
import { icon } from '../lib/ornaments.js';
import { head, photo } from './common.js';

export const meta = {};

const SHOWN = 6;

export function render(s, ctx) {
  const photos = (s.photos || []).filter((p) => p?.src);
  const total = photos.length;
  if (!total) return '';
  const tiles = photos.slice(0, SHOWN).map((p, i) => html`<li class="gal__tile">
      <button type="button" class="gal__btn" data-index="${i}" aria-label="${ctx.t('gallery.open', { n: i + 1, total })}">${photo({ ...p, alt: '' })}</button>
    </li>`);
  return html`${head(s.eyebrow, s.title, html`<p class="phrase gal__hint">${ctx.t('gallery.hint')}</p>`)}
    <ul class="gal">${tiles}</ul>
    ${total > SHOWN ? html`<button type="button" class="btn btn--line gal__all gal__btn" data-index="0">${ctx.t('gallery.moreLabel', { total })}</button>` : ''}
    <dialog class="lightbox" aria-label="${s.title}" aria-roledescription="carosello">
      <button type="button" class="lightbox__btn lightbox__close" data-lb="close" aria-label="${ctx.t('gallery.close')}">${icon('close', 22)}</button>
      <span class="lightbox__count"></span>
      <div class="lightbox__viewport">
        <div class="lightbox__track">
          ${photos.map((p, i) => html`<figure class="lightbox__slide" aria-roledescription="foto" aria-label="${ctx.t('gallery.counter', { n: i + 1, total })}">
            <img class="lightbox__img" data-src="${p.src}" alt="${p.alt || ''}"${p.width ? html` width="${p.width}" height="${p.height}"` : ''} decoding="async" draggable="false">
          </figure>`)}
        </div>
      </div>
      <p class="lightbox__caption" aria-live="polite"></p>
      <div class="lightbox__bar">
        <button type="button" class="lightbox__btn lightbox__nav" data-lb="prev" aria-label="${ctx.t('gallery.prev')}">${icon('prev', 22)}</button>
        <span class="lightbox__swipe" aria-hidden="true">${ctx.t('gallery.swipe')}</span>
        <button type="button" class="lightbox__btn lightbox__nav" data-lb="next" aria-label="${ctx.t('gallery.next')}">${icon('next', 22)}</button>
      </div>
    </dialog>`;
}

export const enhance = madreperlaEnhance;
