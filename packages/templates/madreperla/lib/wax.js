// Sigillo di ceralacca fotografico con il monogramma degli sposi in rilievo.
// Usato sulla busta (lì l'immagine è un <img> precaricato) e nella chiusura (sfondo CSS).
import { html } from './html.js';

// Monogramma sul sigillo (viewBox 124×162): iniziale sopra in Pinyon 64 a x 34, sotto in Pinyon 52.
// Le maiuscole larghe di Pinyon uscirebbero dall'ovale interno (x 24–102, y 25–140):
// per loro x e corpo sono corretti, misurati sul font. [x, corpo, spostamento verticale]
const MONO = [
  { x: 34, y: 78, size: 64 },
  { x: 34, y: 130, size: 52 },
];
export const MONOGRAM_FIT = {
  A: [[29, 64]],
  B: [[31, 64]],
  D: [[32, 64]],
  F: [[28, 62]],
  H: [[28, 57]],
  I: [[32, 64]],
  J: [[36, 54], [36, 44, -6]],
  K: [[28, 53], [31, 52]],
  L: [[30, 64]],
  M: [[28.5, 54], [33, 52]],
  N: [[29, 48], [29, 49]],
  T: [[28.5, 59]],
  W: [[28.5, 46], [28.5, 47]],
  X: [[28.5, 59]],
};

/** Le due iniziali: dal monogramma ("G M", "G & M", "GM"), altrimenti dai nomi. */
export function monogramInitials(couple) {
  const letters = [...String(couple.monogram ?? '')].filter((c) => /\p{L}/u.test(c));
  const first = (s) => [...String(s ?? '').trim()][0] ?? '';
  const pair = letters.length >= 2 ? [letters[0], letters[letters.length - 1]] : [first(couple.partner1), first(couple.partner2)];
  return pair.map((c) => c.toLocaleUpperCase());
}

/** Posizione e corpo di ogni iniziale, con le correzioni per lettera. */
export function monogramLayout(initials) {
  return initials.map((c, i) => {
    const [x, size, dy = 0] = MONOGRAM_FIT[c]?.[i] ?? [MONO[i].x, MONO[i].size];
    return { char: c, x, y: MONO[i].y + dy, size };
  });
}

// Rilievo: ombra sotto, luce sopra (luce dall'alto), lettera nel colore della cera.
const RELIEF = [
  ['rgba(80,58,32,0.6)', 'translate(0,1.3)'],
  ['rgba(255,246,228,0.75)', 'translate(0,-0.8)'],
  ['#B89971', null],
];

export function monogramSvg(couple) {
  const [a, b] = monogramLayout(monogramInitials(couple));
  const group = ([color, transform]) => html`<g fill="${color}" stroke="${color}" stroke-width="0.45" stroke-linejoin="round"${transform ? html` transform="${transform}"` : ''}>
    <text x="${a.x}" y="${a.y}" font-family="Pinyon Script, cursive" font-size="${a.size}">${a.char}</text>
    <text x="51" y="95" font-family="Cormorant Garamond, serif" font-style="italic" font-size="24">&amp;</text>
    <text x="${b.x}" y="${b.y}" font-family="Pinyon Script, cursive" font-size="${b.size}">${b.char}</text>
  </g>`;
  return html`<svg class="env__mono" viewBox="0 0 124 162" aria-hidden="true" focusable="false">${RELIEF.map(group)}</svg>`;
}

/** Sigillo statico per le sezioni: foto e ombra dal CSS (.wax), monogramma vivo sopra. */
export function waxSeal(couple, cls = '') {
  return html`<span class="wax ${cls}" aria-hidden="true">${monogramSvg(couple)}</span>`;
}
