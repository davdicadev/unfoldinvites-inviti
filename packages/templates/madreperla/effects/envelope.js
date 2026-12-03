// Busta chiusa a tutto schermo e sequenza di apertura (Storyboard, ≈3,2 s):
//   0–180     tocco: il sigillo si schiaccia, l'anello sparisce, i nomi si attenuano
//   180–600   il sigillo si spezza in due metà (clip-path lungo la crepa, monogramma compreso)
//             che cadono e svaniscono; 4 briciole cadono
//   500–1300  il lembo ruota (rotateX 0→180°) e passa dietro al biglietto · musica;
//             le sue ombre portate svaniscono nei primi 300 ms
//   1200–2300 il biglietto sale; da 1900 la busta scivola in basso e svanisce
//   2100–2800 il biglietto si ingrandisce e diventa la copertina; poi la rivelazione
// Un secondo tocco salta all'ultimo fotogramma (dissolvenza 250 ms).
// Movimento ridotto: dissolvenza busta → copertina in 400 ms.

import { html, raw, toString } from '../lib/html.js';
import { icon } from '../lib/ornaments.js';
import { archPath } from '../lib/arch.js';
import { animate, EASE, finished, revealSequence } from '../lib/motion.js';

// Gli asset stanno nel template: il percorso si calcola da questo file, non dalla pagina.
const asset = (p) => new URL(`../assets/${p}`, import.meta.url).href;
const CARTA = asset('textures/carta-goffrata.webp');
const SEAL = asset('art/sigillo-ceralacca.webp');
const SEAL_SHADOW = asset('art/sigillo-ombra.webp');

// Bordi della tasca (sopra la carta) e del lembo: righe chiare e scure come una piega vera.
const POCKET_EDGE = `<svg class="env__lines" viewBox="0 0 390 844" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<path d="M0,844 L195,520 L390,844" fill="none" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
<path d="M0,844 L195,521.5 L390,844" fill="none" stroke="#B9A688" stroke-opacity="0.45" stroke-width="1" vector-effect="non-scaling-stroke"/>
</svg>`;
const FLAP_EDGE = `<svg class="env__lines" viewBox="0 0 390 510" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<path d="M0,5.5 L195,500 L390,5.5" fill="none" stroke="#9C8A70" stroke-opacity="0.45" stroke-width="1" vector-effect="non-scaling-stroke"/>
<path d="M0,3.5 L195,497 L390,3.5" fill="none" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="1.3" vector-effect="non-scaling-stroke"/>
</svg>`;
const RING = `<svg class="env__ring" width="188" height="224" viewBox="0 0 188 224" aria-hidden="true" focusable="false"><ellipse cx="94" cy="112" rx="92" ry="110" fill="none" stroke="#3E4E6B" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="2 6"/></svg>`;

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

function monogramSvg(couple) {
  const [a, b] = monogramLayout(monogramInitials(couple));
  const group = ([color, transform]) => html`<g fill="${color}" stroke="${color}" stroke-width="0.45" stroke-linejoin="round"${transform ? html` transform="${transform}"` : ''}>
    <text x="${a.x}" y="${a.y}" font-family="Pinyon Script, cursive" font-size="${a.size}">${a.char}</text>
    <text x="51" y="95" font-family="Cormorant Garamond, serif" font-style="italic" font-size="24">&amp;</text>
    <text x="${b.x}" y="${b.y}" font-family="Pinyon Script, cursive" font-size="${b.size}">${b.char}</text>
  </g>`;
  return html`<svg class="env__mono" viewBox="0 0 124 162" aria-hidden="true" focusable="false">${RELIEF.map(group)}</svg>`;
}

// Crepa del sigillo: la metà sinistra è ritagliata in CSS, questa è la destra (stessa linea)
const CRACK_RIGHT = 'polygon(53% 0, 100% 0, 100% 100%, 52% 100%, 47% 83%, 55% 66%, 45% 50%, 56% 33%, 47% 17%)';

// Briciole che si staccano dal bordo inferiore del sigillo
const CRUMBS = [
  [-22, 66, 3.2, '#B49A79'],
  [24, 64, 2.6, '#9C8263'],
  [4, 74, 3.4, '#C2A988'],
  [-8, 72, 2.2, '#9C8263'],
];

export function renderEnvelope(ctx) {
  const { couple, event, envelope } = ctx.content;
  const mono = monogramSvg(couple);
  // Il sigillo è disegnato due volte, ritagliato lungo la stessa crepa: al tocco si spezza in due metà.
  const half = (side) => html`<span class="env__seal-half env__seal-half--${side}"><img src="${SEAL}" alt="" width="124" height="162" decoding="async">${mono}</span>`;
  return toString(html`<div class="env" data-state="closed">
    <div class="env__back carta" aria-hidden="true"></div>
    <div class="env__card" aria-hidden="true">
      <div class="env__card-arch"></div>
      <p class="env__card-name">${couple.partner1}</p>
      <p class="env__card-and">&amp;</p>
      <p class="env__card-name">${couple.partner2}</p>
    </div>
    <div class="env__body" aria-hidden="true">
      <div class="carta env__piece env__piece--l"><i></i></div>
      <div class="carta env__piece env__piece--r"><i></i></div>
      <div class="carta env__piece env__piece--b"><i></i></div>
      ${raw(POCKET_EDGE)}
    </div>
    <div class="env__mark" aria-hidden="true"><span class="env__seal-mark"></span></div>
    <div class="env__cast" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="env__flap" aria-hidden="true">
      <div class="env__flap-front">
        <div class="env__flap-paper"><div class="carta"></div><i class="env__fold"></i></div>
        ${raw(FLAP_EDGE)}
      </div>
      <div class="env__flap-back"><div class="carta"></div><i></i></div>
    </div>
    <div class="env__names" aria-hidden="true">
      <p class="lbl env__eyebrow">${envelope.eyebrow}</p>
      <p class="env__name">${couple.partner1}</p>
      <p class="env__and">&amp;</p>
      <p class="env__name">${couple.partner2}</p>
    </div>
    <div class="env__seal-wrap">
      ${raw(RING)}
      <span class="env__pulse" aria-hidden="true"></span>
      <span class="env__seal" aria-hidden="true"><img class="env__seal-shadow" src="${SEAL_SHADOW}" alt="" width="164" height="202" decoding="async">${half('a')}${half('b')}</span>
      ${CRUMBS.map(([x, y, r, c]) => html`<span class="env__crumb" style="--x:${x}px;--y:${y}px;--r:${r}px;--c:${c}" aria-hidden="true"></span>`)}
      <button type="button" class="env__open" aria-label="${ctx.t('envelope.open')}"></button>
    </div>
    <div class="env__date" aria-hidden="true">
      <p class="env__date-num">${ctx.fmt.dateNumeric(event.start)}</p>
      <p class="lbl">${event.place}</p>
    </div>
    <div class="env__hint" aria-hidden="true">
      ${icon('hand', 22, { strokeWidth: 1.3 })}
      <p>${envelope.hint}</p>
    </div>
  </div>`);
}

/** Carta e sigillo pronti prima di mostrare la busta (al massimo 1,5 s di attesa). */
function preload() {
  const decode = (src) => {
    const img = new Image();
    img.src = src;
    return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
  };
  const wait = new Promise((r) => setTimeout(r, 1500));
  return Promise.race([Promise.all([CARTA, SEAL, SEAL_SHADOW].map(decode)), wait]);
}

/** Linee della copertina che entrano in sequenza (momento 3, la rivelazione). */
function revealCover(cover, reduced) {
  const lines = cover?.querySelectorAll('[data-reveal]') ?? [];
  return revealSequence(lines, { y: 12, duration: 600, stagger: 120, reduced });
}

/**
 * Monta la busta sopra la pagina. Prima dell'apertura la pagina non scorre.
 * @param {HTMLElement} host
 * @param {object} ctx
 * @param {{onOpen?: () => void, onMusicStart?: () => void}} hooks
 */
export function mountEnvelope(host, ctx, { onOpen, onMusicStart } = {}) {
  host.insertAdjacentHTML('afterbegin', renderEnvelope(ctx));
  const env = host.querySelector('.env');
  const $ = (s) => env.querySelector(s);
  preload().then(() => { env.dataset.ready = ''; });
  document.documentElement.classList.add('is-sealed');

  const main = document.getElementById('invito');
  const cover = main?.querySelector('.sec--cover');
  main?.setAttribute('inert', '');
  main?.setAttribute('aria-hidden', 'true');

  const reduced = ctx.reducedMotion;
  const running = [];
  let state = 'closed';

  const finish = () => {
    if (state === 'done') return;
    state = 'done';
    running.forEach((a) => a?.cancel());
    env.remove();
    document.documentElement.classList.remove('is-sealed');
    main?.removeAttribute('inert');
    main?.removeAttribute('aria-hidden');
    if (cover) {
      cover.getAnimations?.().forEach((a) => a.cancel());
      cover.style.removeProperty('opacity');
    }
    const h1 = main?.querySelector('h1');
    if (h1) {
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  };

  /** Salto: tutto alla copertina finale con una dissolvenza di 250 ms. */
  const skip = () => {
    if (state !== 'opening') return;
    state = 'skipping';
    running.forEach((a) => a?.pause());
    if (cover) {
      cover.getAnimations?.().forEach((a) => a.cancel());
      cover.style.opacity = '1';
      cover.querySelectorAll('[data-reveal]').forEach((el) => {
        el.getAnimations?.().forEach((a) => a.cancel());
        el.classList.remove('is-revealing');
        el.classList.add('is-revealed');
      });
    }
    const fade = animate(env, [{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: 'ease-out' });
    finished(fade).then(() => { state = 'opening'; finish(); });
  };

  const add = (a) => { if (a) running.push(a); return a; };
  /** Esegue fn al tempo ms della sequenza, sulla stessa timeline delle animazioni. */
  const at = (ms, fn) => {
    const t = add(animate(env, [{}, {}], { duration: ms, fill: 'none' }));
    if (t) t.onfinish = () => { if (state === 'opening') fn(); };
    else setTimeout(fn, ms);
  };

  const open = () => {
    state = 'opening';
    env.dataset.state = 'opening';
    onOpen?.();
    navigator.vibrate?.(10);

    if (reduced || typeof env.animate !== 'function') {
      onMusicStart?.();
      const a = animate(env, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-out' });
      finished(a).then(() => {
        finish();
        revealCover(cover, true);
      });
      return;
    }

    const H = env.clientHeight;
    const W = env.clientWidth;

    // 0–180 ms · tocco
    add(animate($('.env__seal'), [{ transform: 'scale(1)' }, { transform: 'scale(.94)', offset: 0.5 }, { transform: 'scale(1)' }], { duration: 180, easing: EASE.press }));
    add(animate($('.env__ring'), [{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: EASE.press }));
    add(animate($('.env__pulse'), [{ opacity: 1 }, { opacity: 0 }], { duration: 150 }));
    add(animate($('.env__names'), [{ opacity: 1 }, { opacity: 0.6 }], { duration: 180, easing: EASE.press }));
    add(animate($('.env__hint'), [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }));
    add(animate($('.env__date'), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 100 }));

    // 180–600 ms · il sigillo si spezza: due metà, X ±16, Y +40, rotate ∓10°, opacità → 0
    // La metà destra resta intera (sotto la sinistra) finché non si spezza: nessuna riga sottile sulla crepa.
    [['--a', -16, 10, {}], ['--b', 16, -10, { clipPath: CRACK_RIGHT }]].forEach(([side, x, r, clip]) => add(animate($(`.env__seal-half${side}`), [
      { ...clip, opacity: 1, transform: 'translate(0,0) rotate(0)' },
      { ...clip, opacity: 0, transform: `translate(${x}px,40px) rotate(${r}deg)` },
    ], { duration: 420, delay: 180, easing: EASE.break, fill: 'forwards' })));
    add(animate($('.env__seal-shadow'), [{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 180, fill: 'forwards' }));
    add(animate($('.env__seal-mark'), [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0.55 }], { duration: 600, delay: 180, fill: 'forwards' }));
    env.querySelectorAll('.env__crumb').forEach((c, i) => add(animate(c, [
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(60px)' },
    ], { duration: 380, delay: 220 + i * 30, easing: EASE.break })));

    // 500–1300 ms · il lembo si apre e a metà corsa passa dietro al biglietto
    at(500, () => onMusicStart?.());
    add(animate($('.env__names'), [{ opacity: 0.6 }, { opacity: 0 }], { duration: 300, delay: 500, easing: 'ease-in', fill: 'forwards' }));
    const flap = $('.env__flap');
    add(animate(flap, [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }], { duration: 800, delay: 500, easing: EASE.flap }));
    add(animate($('.env__cast'), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 500, fill: 'forwards' }));
    at(900, () => env.classList.add('is-flap-behind'));

    // 1200–2300 ms · il biglietto esce
    const card = $('.env__card');
    add(animate(card, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 650 }));
    const lift = -(card.offsetTop - H * (60 / 844));
    add(animate(card, [{ transform: 'translateY(0)' }, { transform: `translateY(${lift}px)` }], { duration: 1100, delay: 1200, easing: EASE.outSoft }));
    ['.env__back', '.env__body', '.env__mark', '.env__flap', '.env__seal-wrap'].forEach((s) => add(animate($(s), [
      { opacity: 1, translate: '0 0' },
      { opacity: 0, translate: '0 160px' },
    ], { duration: 500, delay: 1900, easing: 'ease-in', fill: 'forwards' })));

    // 2100–2800 ms · il biglietto diventa la copertina
    const cardTop = card.offsetTop + lift;
    const cardCenter = cardTop + card.offsetHeight / 2;
    const dy = cardCenter - H / 2;
    const s = Math.min(card.offsetWidth / W, 0.9);
    if (cover) {
      add(animate(cover, [
        { opacity: 0, transform: `translateY(${dy}px) scale(${s})` },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ], { duration: 700, delay: 2100, easing: EASE.cover }));
    }
    add(animate(card, [
      { opacity: 1, scale: '1' },
      { opacity: 0, scale: `${1 / s}` },
    ], { duration: 700, delay: 2100, easing: EASE.cover, fill: 'forwards' }));

    const end = add(animate(env, [{ visibility: 'visible' }, { visibility: 'visible' }], { duration: 2800 }));
    finished(end).then(() => {
      if (state !== 'opening') return;
      finish();
      revealCover(cover, false);
    });
  };

  // Linee della copertina nascoste finché non arriva la rivelazione
  cover?.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-waiting'));
  if (cover && !reduced) cover.style.opacity = '0';

  $('.env__open').addEventListener('click', () => {
    if (state === 'closed') open();
    else skip();
  });
  // Secondo tocco ovunque durante la sequenza → salto
  env.addEventListener('pointerdown', (e) => {
    if (state === 'opening' && !e.target.closest('.env__open')) skip();
  });

  // Il disegno del biglietto: arco come nella copertina
  const arch = $('.env__card-arch');
  requestAnimationFrame(() => {
    const w = arch.clientWidth;
    const h = arch.clientHeight;
    if (w && h) {
      arch.innerHTML = `<svg width="${w}" height="${h}" viewBox="-1 -1 ${w + 2} ${h + 2}" aria-hidden="true"><path d="${archPath(0, 0, w, h, { r: 14 })}" fill="none" stroke="#D8CAB5" stroke-width="1.2"/></svg>`;
    }
  });

  return env;
}
