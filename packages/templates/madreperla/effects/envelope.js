// Busta chiusa a tutto schermo e sequenza di apertura (Storyboard, ≈3,2 s):
//   0–180     tocco: il sigillo si schiaccia, l'anello sparisce, i nomi si attenuano
//   180–500   il sigillo si stacca dalla parte inferiore (resta attaccato al lembo), 4 briciole cadono
//   500–1300  il lembo ruota (rotateX 0→180°) portando con sé il sigillo e passa dietro al biglietto · musica
//   1200–2300 il biglietto sale; da 1900 la busta scivola in basso e svanisce
//   2100–2800 il biglietto si ingrandisce e diventa la copertina; poi la rivelazione
// Un secondo tocco salta all'ultimo fotogramma (dissolvenza 250 ms).
// Movimento ridotto: dissolvenza busta → copertina in 400 ms.

import { html, toString } from '../lib/html.js';
import { seal, icon } from '../lib/ornaments.js';
import { archPath } from '../lib/arch.js';
import { animate, EASE, finished, revealSequence } from '../lib/motion.js';

// La texture sta negli asset del template: il percorso si calcola da questo file, non dalla pagina.
const PAPER = new URL('../assets/textures/paper.jpg', import.meta.url).href;

const POCKET = `<svg class="env__pocket" viewBox="0 0 390 844" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="envSideL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E9DFD1"/><stop offset="1" stop-color="#F3ECE3"/></linearGradient>
<linearGradient id="envSideR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#E6DCCD"/><stop offset="1" stop-color="#F1E9DF"/></linearGradient>
<linearGradient id="envBottom" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#EBE2D5"/><stop offset="1" stop-color="#F6F0E8"/></linearGradient>
<pattern id="envPaper" patternUnits="userSpaceOnUse" width="256" height="256"><image href="${PAPER}" width="256" height="256"/></pattern>
<clipPath id="envPocketClip"><path d="M0,844 L0,0 L195,560 Z M390,844 L390,0 L195,560 Z M0,844 L195,520 L390,844 Z"/></clipPath>
</defs>
<path d="M0,844 L0,0 L195,560 Z" fill="url(#envSideL)"/>
<path d="M390,844 L390,0 L195,560 Z" fill="url(#envSideR)"/>
<path d="M0,844 L195,520 L390,844 Z" fill="url(#envBottom)"/>
<rect width="390" height="844" fill="url(#envPaper)" clip-path="url(#envPocketClip)" style="mix-blend-mode:multiply"/>
<path d="M0,844 L195,520 L390,844" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
<path d="M0,844 L195,521.5 L390,844" fill="none" stroke="#CDBDA6" stroke-opacity="0.5" stroke-width="1" vector-effect="non-scaling-stroke"/>
</svg>`;

const FLAP = `<svg class="env__flap-svg" viewBox="0 0 390 510" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="envFlap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F2EB"/><stop offset="0.55" stop-color="#F1E9DE"/><stop offset="1" stop-color="#E9DECF"/></linearGradient>
<radialGradient id="envSheen" cx="0.3" cy="0.2" r="0.7"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.8"/><stop offset="0.5" stop-color="#EEE8F2" stop-opacity="0.35"/><stop offset="1" stop-color="#E6EDF2" stop-opacity="0"/></radialGradient>
<clipPath id="envFlapClip"><path d="M0,0 L390,0 L390,4 L195,498 L0,4 Z"/></clipPath>
<pattern id="envFlapPaper" patternUnits="userSpaceOnUse" width="256" height="256"><image href="${PAPER}" width="256" height="256"/></pattern>
</defs>
<path class="env__flap-shadow" d="M-4,8 L195,498 L394,8 Z" fill="#B9A688" fill-opacity="0.22" transform="translate(0,10)"/>
<path class="env__flap-shadow" d="M-4,8 L195,498 L394,8 Z" fill="#B9A688" fill-opacity="0.16" transform="translate(0,4)"/>
<path d="M0,0 L390,0 L390,4 L195,498 L0,4 Z" fill="url(#envFlap)"/>
<path d="M0,0 L390,0 L390,4 L195,498 L0,4 Z" fill="url(#envSheen)"/>
<rect width="390" height="510" fill="url(#envFlapPaper)" clip-path="url(#envFlapClip)" style="mix-blend-mode:multiply"/>
<g clip-path="url(#envFlapClip)"><rect class="env__sheen" x="-120" y="0" width="160" height="510" fill="#FFFFFF" fill-opacity="0.28" transform="skewX(-18)"/></g>
<path d="M14,8 L195,468 L376,8" fill="none" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
<path d="M14,9.5 L195,469.5 L376,9.5" fill="none" stroke="#CDBDA6" stroke-opacity="0.55" stroke-width="0.8" vector-effect="non-scaling-stroke"/>
</svg>`;

const LINING = `<svg class="env__lining-svg" viewBox="0 0 390 510" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<defs><pattern id="envLiningPaper" patternUnits="userSpaceOnUse" width="256" height="256"><image href="${PAPER}" width="256" height="256"/></pattern><clipPath id="envLiningClip"><path d="M0,0 L390,0 L390,4 L195,498 L0,4 Z"/></clipPath></defs>
<path d="M0,0 L390,0 L390,4 L195,498 L0,4 Z" fill="#F6EAE5"/>
<rect width="390" height="510" fill="url(#envLiningPaper)" clip-path="url(#envLiningClip)" style="mix-blend-mode:multiply"/>
<path d="M14,8 L195,468 L376,8" fill="none" stroke="#E7D3CB" stroke-width="1" vector-effect="non-scaling-stroke"/>
</svg>`;

// Briciole che si staccano dal bordo inferiore del sigillo
const CRUMBS = [
  [-22, 46, 3.2, '#B49A79'],
  [24, 44, 2.6, '#9C8263'],
  [4, 54, 3.4, '#C2A988'],
  [-8, 52, 2.2, '#9C8263'],
];

export function renderEnvelope(ctx) {
  const { couple, event, envelope } = ctx.content;
  const waxSeal = seal({ monogram: couple.monogram, size: 110, cls: 'seal env__seal-svg' });
  return toString(html`<div class="env" data-state="closed">
    <div class="env__back" aria-hidden="true"></div>
    <div class="env__card" aria-hidden="true">
      <div class="env__card-arch"></div>
      <p class="env__card-name">${couple.partner1}</p>
      <p class="env__card-and">&amp;</p>
      <p class="env__card-name">${couple.partner2}</p>
    </div>
    <div class="env__body" aria-hidden="true"></div>
    <div class="env__mark" aria-hidden="true"><span class="env__seal-mark"></span></div>
    <div class="env__flap" aria-hidden="true">
      <div class="env__flap-front"><span class="env__seal">${waxSeal}</span></div>
      <div class="env__flap-back"></div>
    </div>
    <div class="env__names" aria-hidden="true">
      <p class="lbl env__eyebrow">${envelope.eyebrow}</p>
      <p class="env__name">${couple.partner1}</p>
      <p class="env__and">&amp;</p>
      <p class="env__name">${couple.partner2}</p>
    </div>
    <div class="env__seal-wrap">
      <span class="env__ring" aria-hidden="true"></span>
      <span class="env__pulse" aria-hidden="true"></span>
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
  $('.env__body').innerHTML = POCKET;
  $('.env__flap-front').insertAdjacentHTML('afterbegin', FLAP);
  $('.env__flap-back').innerHTML = LINING;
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

    // 180–500 ms · il sigillo si stacca dalla parte inferiore e resta sul lembo
    add(animate($('.env__seal'), [
      { transform: 'translateY(0) rotate(0) scale(1)' },
      { transform: 'translateY(-7px) rotate(-3deg) scale(1.04)' },
    ], { duration: 320, delay: 180, easing: EASE.outSoft, fill: 'forwards' }));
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
    env.querySelectorAll('.env__flap-shadow').forEach((s) => add(animate(s, [{ opacity: 1 }, { opacity: 0 }], { duration: 800, delay: 500 })));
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
