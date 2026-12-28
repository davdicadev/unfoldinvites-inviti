// Icone e piccoli decori di Zagara (dalla pagina "Stile" del canvas di Claude Design).
// Icone a tratto (stroke = currentColor), raccolte in uno sprite SVG inserito una volta sola.
// I decori dipinti (maioliche, rami di limone, illustrazioni) sono immagini in assets/art.

import { raw } from '../../madreperla/lib/html.js';
import { SHARED_ICON_SYMBOLS } from '../../core/icons.js';

export const SPRITE = `
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></symbol>
  <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14" rx="1.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></symbol>
  <symbol id="i-copy" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></symbol>
  <symbol id="i-external" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></symbol>
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="i-hand" viewBox="0 0 24 24"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14.6a1.5 1.5 0 0 1 2.4-1.8L9 15"/></symbol>
  <symbol id="i-bed" viewBox="0 0 24 24"><path d="M3 19V7M3 13h18v6M21 19v-4a3 3 0 0 0-3-3h-7v1"/><circle cx="7" cy="10.5" r="1.8"/></symbol>
  <symbol id="i-car" viewBox="0 0 24 24"><path d="M3 17h18M5 17l1.6-5.2A2 2 0 0 1 8.5 10.4h7a2 2 0 0 1 1.9 1.4L19 17"/><path d="M4 17c1.5 2.2 4 2.2 5.5 0c1.5 2.2 4 2.2 5.5 0c1.5 2.2 4 2.2 5.5 0" stroke-width="1.2"/><path d="M12 10.4V5l4 3"/></symbol>
  <symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></symbol>
  <symbol id="i-alert" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></symbol>
  <symbol id="i-arrow-down" viewBox="0 0 16 26"><path d="M8 2v20"/><path d="M3 17l5 5 5-5"/></symbol>
  <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-prev" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
  <symbol id="i-next" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-minus" viewBox="0 0 24 24"><path d="M5 12h14"/></symbol>
  <symbol id="i-send" viewBox="0 0 24 24"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z"/></symbol>
  <symbol id="i-edit" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></symbol>
  <symbol id="i-replay" viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></symbol>
  <symbol id="i-speaker-on" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></symbol>
  <symbol id="i-speaker-off" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></symbol>
  <symbol id="s-limone" viewBox="0 0 120 16"><path d="M4 8h40M76 8h40" stroke="#C9B48E" stroke-width="1"/><ellipse cx="60" cy="8" rx="7" ry="5" fill="#F0C23B" stroke="#B8901E" stroke-width="0.8"/><path d="M52 8c-4-4-9-4-12 0c3 3 8 3 12 0z" fill="#3E6A3A"/></symbol>
  <!-- Icone condivise per Viaggio e alloggi (core/icons.js) -->
  ${SHARED_ICON_SYMBOLS}
</svg>`;

export function injectSprite(doc = document) {
  if (doc.getElementById('unfold-sprite')) return;
  const holder = doc.createElement('div');
  holder.id = 'unfold-sprite';
  holder.innerHTML = SPRITE;
  doc.body.prepend(holder);
}

/** Icona a tratto: eredita il colore del testo. */
export function icon(name, size = 16, { strokeWidth = 1.5, cls = '' } = {}) {
  return raw(`<svg class="icon ${cls}" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`);
}

/** Separatore: due filetti e un limone con la foglia. */
export const limone = (cls = '') => raw(`<svg class="limone ${cls}" width="120" height="16" aria-hidden="true" focusable="false"><use href="#s-limone"/></svg>`);

/** Fascia di maioliche in testa alle sezioni. */
export const band = (cls = '') => raw(`<div class="band ${cls}" aria-hidden="true"></div>`);

/** Petalo di zagara (SVG), per la pioggia di petali. */
export const PETAL = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 1c3 3 4 7 0 18C6 8 7 4 10 1z" fill="#FFFDF6" stroke="#E6D9BF" stroke-width=".6"/><path d="M10 4v12" stroke="#EADFC6" stroke-width=".5"/></svg>';
