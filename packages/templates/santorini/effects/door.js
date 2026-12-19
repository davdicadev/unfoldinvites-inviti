// Apertura di Santorini: "La porta si apre sul mare" (≈3,6 s).
//
// Strati, dal fondo: mare · gabbiani · muro · anta sinistra · anta destra (tutte 768×1152).
//   0         tocco: il suggerimento svanisce, parte la musica
//   0–1500    le ante ruotano verso l'interno (±76°, cardini al 26% e al 72,5%) e si scuriscono
//   500–1300  compaiono i gabbiani (battito d'ali e deriva lenta)
//   1600–3000 la scena si avvicina (2,3×) al centro della porta
//   2700–3600 la porta svanisce e lascia la pagina
// Un secondo tocco salta alla fine (dissolvenza 250 ms). Movimento ridotto: dissolvenza di 600 ms.
// Il suggerimento compare solo quando le quattro immagini sono caricate.

import { html, raw, toString } from '../../madreperla/lib/html.js';
import { animate, finished } from '../../madreperla/lib/motion.js';

const LEAF = 'cubic-bezier(.45,.05,.2,1)';
const ZOOM = 'cubic-bezier(.55,0,.25,1)';

const GULLS = [
  // x, y, scala, durata del battito, ritardo
  [0, 18, 1, 0.8, 0], [34, 0, 0.8, 0.9, -0.3], [62, 26, 0.65, 1.1, -0.6],
];

function gulls() {
  return `<svg class="door__gulls" viewBox="0 0 100 50" aria-hidden="true" focusable="false">${GULLS.map(([x, y, k, d, delay], i) => `<g class="door__gull-drift${i % 2 ? ' is-alt' : ''}"><g transform="translate(${x} ${y}) scale(${k})"><path class="door__gull" style="animation-duration:${d}s;animation-delay:${delay}s" d="M2 10 q8 -9 16 0 q8 -9 16 0" fill="none" stroke="#1F3A68" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g></g>`).join('')}</svg>`;
}

export function renderDoor(ctx) {
  const { couple, envelope } = ctx.content;
  const names = `${couple.partner1} & ${couple.partner2}`;
  return toString(html`<div class="door" data-state="loading">
    <div class="door__stage">
      <div class="door__zoom">
        <div class="door__layer door__sea" aria-hidden="true"></div>
        ${raw(gulls())}
        <div class="door__layer door__wall" aria-hidden="true"></div>
        <div class="door__layer door__leaf door__leaf--l" aria-hidden="true"></div>
        <div class="door__layer door__leaf door__leaf--r" aria-hidden="true"></div>
        <button type="button" class="door__open" aria-label="${ctx.t('envelope.open', { names })}"></button>
      </div>
    </div>
    <div class="door__hint" aria-hidden="true">
      <p class="door__names">${couple.partner1} <span class="door__and">&amp;</span> ${couple.partner2}</p>
      <p class="door__tap">${envelope?.hint || ''}</p>
    </div>
    <p class="door__loading" aria-hidden="true">${ctx.t('door.loading')}</p>
  </div>`);
}

/** Indirizzi delle immagini di sfondo degli strati (risolti dal CSS). */
function layerUrls(door) {
  return [...door.querySelectorAll('.door__layer')]
    .map((el) => /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(el).backgroundImage)?.[1])
    .filter(Boolean);
}

function preload(urls, timeout = 5000) {
  const all = Promise.all(urls.map((src) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => (img.decode ? img.decode().catch(() => {}).then(resolve) : resolve());
    img.onerror = resolve;
    img.src = src;
  })));
  return Promise.race([all, new Promise((r) => setTimeout(r, timeout))]);
}

/**
 * Monta la porta sopra la pagina (stessa interfaccia della busta di Madreperla).
 * @param {HTMLElement} host
 * @param {object} ctx
 * @param {{onOpen?: () => void}} hooks
 */
export function mountDoor(host, ctx, { onOpen } = {}) {
  host.insertAdjacentHTML('afterbegin', renderDoor(ctx));
  const door = host.querySelector('.door');
  const $ = (s) => door.querySelector(s);
  document.documentElement.classList.add('is-sealed');
  const main = document.getElementById('invito');
  main?.setAttribute('inert', '');
  main?.setAttribute('aria-hidden', 'true');

  const reduced = ctx.reducedMotion;
  const running = [];
  const add = (a) => { if (a) running.push(a); return a; };
  let state = 'closed';

  preload(layerUrls(door)).then(() => { if (door.dataset.state === 'loading') door.dataset.state = 'closed'; });

  const finish = () => {
    if (state === 'done') return;
    state = 'done';
    running.forEach((a) => a?.cancel());
    door.remove();
    document.documentElement.classList.remove('is-sealed');
    main?.removeAttribute('inert');
    main?.removeAttribute('aria-hidden');
    const h1 = main?.querySelector('h1');
    if (h1) {
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  };

  const skip = () => {
    if (state !== 'opening') return;
    state = 'skipping';
    running.forEach((a) => a?.pause());
    finished(animate(door, [{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: 'ease-out' })).then(() => { state = 'opening'; finish(); });
  };

  const open = () => {
    state = 'opening';
    door.dataset.state = 'opening';
    onOpen?.();
    navigator.vibrate?.(10);

    if (reduced || typeof door.animate !== 'function') {
      finished(animate(door, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' })).then(finish);
      return;
    }

    add(animate($('.door__hint'), [{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }));
    // 0–1500 · le ante ruotano verso il mare e si scuriscono
    add(animate($('.door__leaf--l'), [
      { transform: 'rotateY(0deg)', filter: 'brightness(1)' },
      { transform: 'rotateY(76deg)', filter: 'brightness(.72)' },
    ], { duration: 1500, easing: LEAF, fill: 'forwards' }));
    add(animate($('.door__leaf--r'), [
      { transform: 'rotateY(0deg)', filter: 'brightness(1)' },
      { transform: 'rotateY(-76deg)', filter: 'brightness(.72)' },
    ], { duration: 1500, easing: LEAF, fill: 'forwards' }));
    // 500–1300 · i gabbiani
    add(animate($('.door__gulls'), [{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 500, fill: 'both' }));
    // 1600–3000 · la scena si avvicina alla porta
    add(animate($('.door__zoom'), [{ transform: 'scale(1)' }, { transform: 'scale(2.3)' }], { duration: 1400, delay: 1600, easing: ZOOM, fill: 'forwards' }));
    // 2700–3600 · la porta lascia la pagina
    const fade = add(animate(door, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 2700, easing: 'ease-in-out', fill: 'forwards' }));
    finished(fade).then(() => { if (state === 'opening') finish(); });
  };

  $('.door__open').addEventListener('click', () => {
    if (state === 'closed') open();
    else skip();
  });
  door.addEventListener('pointerdown', (e) => {
    if (state === 'opening' && !e.target.closest('.door__open')) skip();
  });
  return door;
}
