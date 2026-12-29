// Ornamenti e icone di Santorini, presi dalla Tavola dello stile.
// Tratto blu Egeo (stroke = currentColor dove possibile), cupole Cobalto,
// fiori Bouganville. Raccolti in uno sprite SVG inserito una volta sola.

import { raw } from '../../madreperla/lib/html.js';
import { SHARED_ICON_SYMBOLS } from '../../core/icons.js';

const EGEO = '#1F3A68';
const COBALT = '#2B4F9E';
const BOUGAINVILLEA = '#B3245F';
const OLIVE = '#4A6B3A';

export const SPRITE = `
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <symbol id="s-ulivo" viewBox="0 0 132 30"><g fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 17 C40 13 92 13 126 17"/><path d="M22 15.5 c3 -7 10 -9 13 -8 c-2 6 -8 9 -13 8z"/><path d="M36 14.8 c4 6 11 8 14 7 c-2 -6 -9 -8 -14 -7z"/><path d="M52 14.2 c3 -7 10 -9 13 -8 c-2 6 -8 9 -13 8z"/><path d="M80 14.2 c-3 -7 -10 -9 -13 -8 c2 6 8 9 13 8z"/><path d="M96 14.8 c-4 6 -11 8 -14 7 c2 -6 9 -8 14 -7z"/><path d="M110 15.5 c-3 -7 -10 -9 -13 -8 c2 6 8 9 13 8z"/></g><circle cx="66" cy="14" r="2.2" fill="currentColor"/></symbol>
  <symbol id="s-tratto" viewBox="0 0 60 20"><path d="M6 10 C20 7 40 7 54 10" fill="none" stroke-width="1.2" stroke-linecap="round"/><circle cx="30" cy="8.5" r="2.2" fill="currentColor"/></symbol>
  <symbol id="s-chiesa" viewBox="0 0 64 44"><g fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 42 H60"/><path d="M12 42 V22 H44 V42"/><path d="M44 42 V28 H56 V42"/><path d="M18 22 C18 10 38 10 38 22"/><path d="M28 10 V3 M25 6 H31"/><path d="M24 42 V33 a4 4 0 0 1 8 0 V42"/></g><path d="M19 21 C19 11.5 37 11.5 37 21 Z" fill="${COBALT}" fill-opacity="0.85"/></symbol>
  <symbol id="s-calici" viewBox="0 0 64 44"><g fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 h10 l-1 12 a4 4 0 0 1 -8 0 z"/><path d="M25 22 V38 M19 38 h12"/><path d="M34 6 h10 l-1 12 a4 4 0 0 1 -8 0 z"/><path d="M39 22 V38 M33 38 h12"/><path d="M21.5 13 h7 M35.5 13 h7" stroke-width="1"/></g></symbol>
  <symbol id="s-anelli" viewBox="0 0 84 52"><g fill="none" stroke-width="1.5"><ellipse cx="32" cy="30" rx="18" ry="17"/><ellipse cx="32" cy="30" rx="14" ry="13" stroke-width="1"/><ellipse cx="52" cy="30" rx="18" ry="17"/><ellipse cx="52" cy="30" rx="14" ry="13" stroke-width="1"/><path d="M48 10 l4 -6 l4 6 l-4 4 z" stroke-linejoin="round"/></g></symbol>
  <symbol id="s-anfora" viewBox="0 0 84 118"><g fill="none" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 6 h20"/><path d="M34 6 v14 c0 4 -4 6 -4 10"/><path d="M50 6 v14 c0 4 4 6 4 10"/><path d="M30 30 C10 40 6 66 18 86 C24 98 32 108 42 112 C52 108 60 98 66 86 C78 66 74 40 54 30 Z"/><path d="M30 30 c-14 -2 -20 8 -14 18"/><path d="M54 30 c14 -2 20 8 14 18"/><path d="M36 112 h12"/><path d="M42 48 V96"/><path d="M42 58 c-8 -2 -12 -8 -12 -12 c6 0 11 5 12 12z"/><path d="M42 58 c8 -2 12 -8 12 -12 c-6 0 -11 5 -12 12z"/><path d="M42 72 c-8 -2 -12 -8 -12 -12 c6 0 11 5 12 12z"/><path d="M42 72 c8 -2 12 -8 12 -12 c-6 0 -11 5 -12 12z"/><path d="M42 86 c-8 -2 -12 -8 -12 -12 c6 0 11 5 12 12z"/><path d="M42 86 c8 -2 12 -8 12 -12 c-6 0 -11 5 -12 12z"/><path d="M20 40 C30 44 54 44 64 40" stroke-width="1"/></g></symbol>
  <symbol id="s-cappello" viewBox="0 0 150 96"><g fill="none" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 62 C30 74 120 74 142 62 C130 56 112 54 104 54"/><path d="M46 54 C34 54 18 56 8 62"/><path d="M46 56 C44 30 56 18 75 18 C94 18 106 30 104 56 C92 60 58 60 46 56z"/><path d="M47 48 C64 53 88 53 103 48"/><path d="M47 44 C64 49 88 49 103 44"/><path d="M90 46 c10 -8 22 -6 26 2 c-8 6 -20 6 -26 -2z"/><path d="M116 48 l12 -6"/></g><path d="M47 44 C64 49 88 49 103 44 L103 48 C88 53 64 53 47 48 Z" fill="${COBALT}" fill-opacity="0.85"/><g fill="${BOUGAINVILLEA}"><circle cx="96" cy="44" r="3.2"/><circle cx="101" cy="41" r="2.6"/><circle cx="99" cy="47.5" r="2.4"/></g></symbol>
  <symbol id="s-barca" viewBox="0 0 170 120"><g fill="none" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M84 10 V84"/><path d="M84 14 C112 34 126 58 128 80 H84"/><path d="M80 22 C62 40 52 60 50 80 H80 Z"/><path d="M38 88 H136 L124 102 H50 Z"/><path d="M84 10 l12 4 l-12 4"/><path d="M8 110 c10 -5 20 -5 30 0 s20 5 30 0 s20 -5 30 0 s20 5 30 0 s20 -5 30 0"/><path d="M26 118 c8 -4 16 -4 24 0 s16 4 24 0" stroke-width="1"/><path d="M104 118 c8 -4 16 -4 24 0 s16 4 24 0" stroke-width="1"/><path d="M134 26 q5 -5 10 0 q5 -5 10 0"/><path d="M146 40 q4 -4 8 0 q4 -4 8 0"/></g><path d="M38 88 H136 L124 102 H50 Z" fill="${COBALT}" fill-opacity="0.85"/></symbol>
  <symbol id="s-gabbiani" viewBox="0 0 150 70"><g fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 40 q11 -13 22 0 q11 -13 22 0"/><path d="M80 18 q8 -9 16 0 q8 -9 16 0"/><path d="M100 50 q6 -7 12 0 q6 -7 12 0"/></g></symbol>
  <symbol id="s-sole" viewBox="0 0 90 50"><g fill="none" stroke-width="1.4" stroke-linecap="round"><path d="M18 40 a27 27 0 0 1 54 0"/><path d="M45 4 v6 M20 14 l4 4 M70 14 l-4 4 M6 30 h6 M78 30 h6"/><path d="M4 46 h82"/></g></symbol>
  <symbol id="s-villaggio" viewBox="0 0 230 190"><g fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 176 C60 172 170 172 220 176"/><path d="M40 174 V98 H150 V174"/><path d="M150 174 V120 H196 V174"/><path d="M60 98 C60 62 130 62 130 98"/><path d="M66 96 C66 70 124 70 124 96" stroke-width="1"/><path d="M95 62 V44 M88 50 H102"/><path d="M156 120 V86 H190 V120"/><path d="M162 86 C162 72 184 72 184 86"/><path d="M173 72 V60 M168 64 H178"/><path d="M166 108 V98 a7 7 0 0 1 14 0 V108 Z"/><path d="M82 174 V140 a13 13 0 0 1 26 0 V174"/><path d="M95 127 V174"/><path d="M52 122 V112 a5 5 0 0 1 10 0 V122 Z"/><path d="M128 122 V112 a5 5 0 0 1 10 0 V122 Z"/><path d="M164 140 h22 v12 h-22 z"/></g><path d="M62 97 C62 64 128 64 128 97 Z" fill="${COBALT}" fill-opacity="0.85"/><path d="M163 86 C163 73 183 73 183 86 Z" fill="${COBALT}" fill-opacity="0.85"/><circle cx="173" cy="102" r="2.4" fill="currentColor"/></symbol>
  <symbol id="s-foglia" viewBox="0 0 16 22"><path d="M15 21 c-12 -4 -16 -14 -14 -20 c8 2 14 10 14 20z" fill="none" stroke-width="1.4" stroke-linejoin="round"/></symbol>

  <!-- Icone a tratto (24×24) -->
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></symbol>
  <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></symbol>
  <symbol id="i-copy" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></symbol>
  <symbol id="i-cross" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-external" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></symbol>
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="i-hand" viewBox="0 0 24 24"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14.6a1.5 1.5 0 0 1 2.4-1.8L9 15"/></symbol>
  <symbol id="i-bed" viewBox="0 0 24 24"><path d="M3 19V7M3 13h18v6M21 19v-4a3 3 0 0 0-3-3h-7v1"/><circle cx="7" cy="10.5" r="1.8"/></symbol>
  <symbol id="i-none" viewBox="0 0 24 24"><path d="M12 3l2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6z"/><circle cx="12" cy="12" r="1.6"/></symbol>
  <symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></symbol>
  <symbol id="i-alert" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></symbol>
  <symbol id="i-replay" viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></symbol>
  <symbol id="i-arrow-down" viewBox="0 0 24 24"><path d="M12 4v16M6 14l6 6 6-6"/></symbol>
  <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-prev" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
  <symbol id="i-next" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-minus" viewBox="0 0 24 24"><path d="M5 12h14"/></symbol>
  <symbol id="i-send" viewBox="0 0 24 24"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z"/></symbol>
  <symbol id="i-edit" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></symbol>
  <symbol id="i-speaker-on" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></symbol>
  <symbol id="i-speaker-off" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M16 9l5 6M21 9l-5 6"/></symbol>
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
export function icon(name, size = 16, { strokeWidth = 1.7, cls = '' } = {}) {
  return raw(`<svg class="icon ${cls}" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`);
}

/** Ornamento dello sprite (tratto Egeo, ricolorabile con color/stroke da CSS). */
export function ornament(name, w, h, cls = '') {
  return raw(`<svg class="orn orn--${name} ${cls}" width="${w}" height="${h}" stroke="currentColor" aria-hidden="true" focusable="false"><use href="#s-${name}"/></svg>`);
}

/** Ramo d'ulivo (divisore). */
export const ulivo = (cls = '') => ornament('ulivo', 132, 30, cls);
/** Piccolo tratto con punto, a chiusura dei testi. */
export const tratto = (cls = '') => ornament('tratto', 60, 20, cls);

/** Cornice del programma: rami d'ulivo in alto e in basso, tralci sui lati (tagliati all'altezza della lista). */
export function scheduleFrame() {
  const leaves = [];
  for (let i = 0; i < 24; i += 1) {
    const y = 40 + i * 40;
    leaves.push(i % 2
      ? `<path d="M10 ${y} c12 -4 16 -14 14 -20 c-8 2 -14 10 -14 20z"/>`
      : `<path d="M12 ${y} c-12 -4 -16 -14 -14 -20 c8 2 14 10 14 20z"/>`);
  }
  const vine = (cls) => `<svg class="sched__vine ${cls}" viewBox="0 0 24 1000" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false"><g fill="none" stroke="${EGEO}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 0 C9 300 9 700 11 1000"/>${leaves.join('')}</g><g fill="${OLIVE}" fill-opacity="0.9"><circle cx="4" cy="130" r="3"/><circle cx="19" cy="290" r="3"/><circle cx="4" cy="470" r="3"/><circle cx="19" cy="650" r="3"/></g></svg>`;
  const garland = (cls) => `<svg class="sched__garland ${cls}" width="350" height="34" viewBox="0 0 350 34" aria-hidden="true" focusable="false"><g fill="none" stroke="${EGEO}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M40 14 C110 10 240 10 310 14"/><path d="M26 28 c-8 -2 -12 -10 -6 -16 c6 -5 14 0 12 8"/><path d="M324 28 c8 -2 12 -10 6 -16 c-6 -5 -14 0 -12 8"/><path d="M150 14 c8 -10 18 -10 25 -2 c7 -8 17 -8 25 2" stroke-width="1.2"/></g><circle cx="175" cy="20" r="2.4" fill="${EGEO}"/></svg>`;
  return raw(`${garland('sched__garland--top')}${vine('sched__vine--l')}${vine('sched__vine--r')}${garland('sched__garland--bottom')}`);
}

/** Festone di luci del welcome party (largo quanto lo schermo). */
export const LIGHTS = raw(`<svg class="welcome__lights" viewBox="0 0 390 120" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
<path d="M-10 18 C80 70 150 70 195 40 C240 70 310 70 400 18" fill="none" stroke="${EGEO}" stroke-width="1.2"/>
<g fill="#FBFAF7" stroke="${EGEO}" stroke-width="1.2"><path d="M36 42 v6 a5 7 0 1 0 0.1 0z"/><path d="M78 56 v6 a5 7 0 1 0 0.1 0z"/><path d="M120 62 v6 a5 7 0 1 0 0.1 0z"/><path d="M160 54 v6 a5 7 0 1 0 0.1 0z"/><path d="M230 54 v6 a5 7 0 1 0 0.1 0z"/><path d="M270 62 v6 a5 7 0 1 0 0.1 0z"/><path d="M312 56 v6 a5 7 0 1 0 0.1 0z"/><path d="M354 42 v6 a5 7 0 1 0 0.1 0z"/></g>
<g fill="#E9C46A" fill-opacity="0.55"><circle cx="36" cy="55" r="3"/><circle cx="78" cy="69" r="3"/><circle cx="120" cy="75" r="3"/><circle cx="160" cy="67" r="3"/><circle cx="230" cy="67" r="3"/><circle cx="270" cy="75" r="3"/><circle cx="312" cy="69" r="3"/><circle cx="354" cy="55" r="3"/></g>
</svg>`);

/** Petali di bouganville che cadono quando la maiolica sparisce. */
export const PETALS = [
  [40, 60, 0.85], [330, 40, 0.75], [360, 150, 0.8], [22, 210, 0.7],
  [60, 320, 0.8], [320, 300, 0.85], [190, 14, 0.6], [120, 340, 0.6],
];
export function petals() {
  return raw(`<svg class="scr__petals" viewBox="0 0 390 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${PETALS.map(([x, y, o], i) => `<path class="scr__petal" style="--i:${i}" d="M${x} ${y} c6 -8 16 -6 16 2 c0 8 -10 10 -16 -2z" fill="${BOUGAINVILLEA}" fill-opacity="${o}"/>`).join('')}<g fill="${OLIVE}" fill-opacity="0.75"><path class="scr__petal" style="--i:3" d="M70 110 c6 -10 14 -10 16 -8 c-4 8 -10 10 -16 8z"/><path class="scr__petal" style="--i:6" d="M300 230 c6 -10 14 -10 16 -8 c-4 8 -10 10 -16 8z"/></g></svg>`);
}

/** Motivo della maiolica (tessera 58 px), disegnato anche nel canvas del gratta e scopri. */
export const TILE = {
  size: 58,
  ground: '#24489A',
  light: '#F7F4EE',
  star: 'M29 6 C38 18 40 20 52 29 C40 38 38 40 29 52 C20 40 18 38 6 29 C18 20 20 18 29 6 Z',
  corners: 'M0 0 L8 0 L0 8 Z M58 0 L50 0 L58 8 Z M0 58 L8 58 L0 50 Z M58 58 L50 58 L58 50 Z',
  ticks: 'M29 14 V22 M29 36 V44 M14 29 H22 M36 29 H44',
};
