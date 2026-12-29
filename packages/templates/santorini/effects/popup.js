// Save the Date 3D Pop-Up Santorini (prototipo approvato, ≈2,7 s).
// Una cartolina con la porta: al tocco la copertina cade in avanti e diventa il piano; gli strati
// ad acquerello si alzano uno dopo l'altro (mare, scogliera, chiesa, bouganville, cartiglio con i
// nomi) e arrivano i gabbiani. Aperta, si inclina con il telefono o con il mouse; un tocco la
// richiude, "Rivedi" la richiude e la riapre. Movimento ridotto: solo dissolvenze, niente inclinazione.
// I movimenti stanno in styles/popup.css; qui gli stati (chiusa → si apre → aperta → si chiude).

import { html, raw, toString } from '../../madreperla/lib/html.js';
import { icon } from '../lib/ornaments.js';

const LAYERS = ['mare', 'scogliera', 'chiesa'];
const GULLS = raw('<svg class="pop__gulls" viewBox="0 0 200 90" focusable="false"><g class="pop__drift" fill="none" stroke="#1F3A68" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path class="pop__gull" d="M20 50 q9 -10 18 0 q9 -10 18 0"/><path class="pop__gull" d="M84 22 q7 -8 14 0 q7 -8 14 0"/><path class="pop__gull" d="M130 60 q11 -12 22 0 q11 -12 22 0"/></g></svg>');

export function renderPopup(ctx) {
  const { couple, event, envelope } = ctx.content;
  const names = `${couple.partner1} & ${couple.partner2}`;
  const longest = Math.max(couple.partner1.length, couple.partner2.length);
  const long = names.length > 16 ? ` pop--long${longest > 15 ? ' pop--longest' : ''}` : '';
  const date = ctx.fmt.dateNumeric(event.start);
  const std = ctx.t('popup.eyebrow');
  return toString(html`<section class="pop${long}" data-state="closed" aria-label="${std}">
    <div class="pop__in">
      <p class="pop__eyebrow">${ctx.t('popup.keep')}</p>
      <div class="pop__scene" aria-hidden="true"><div class="pop__cam"><div class="pop__tilt">
        <div class="pop__back"></div>
        <div class="pop__floor"></div>
        <div class="pop__cover">
          <div class="pop__face"><div class="pop__label"><p class="pop__std">${std}</p><p class="pop__label-date">${date}</p></div></div>
          <div class="pop__face pop__face--in"></div>
        </div>
        ${LAYERS.map((l) => html`<div class="pop__l pop__l--${l}"></div>`)}
        ${GULLS}
        <div class="pop__l pop__l--bouganville"></div>
        <div class="pop__l pop__l--cartiglio">
          <p class="pop__std">${std}</p>
          <p class="pop__names"><span>${couple.partner1}</span> <span>&amp; ${couple.partner2}</span></p>
          <p class="pop__date">${date}</p>
        </div>
      </div></div></div>
      <button type="button" class="pop__toggle" aria-expanded="false" aria-label="${ctx.t('envelope.open', { names })}"></button>
      <div class="pop__closed" aria-hidden="true">
        <p class="pop__closed-names">${names}</p>
        <p class="pop__tap">${envelope?.hint || ''}</p>
      </div>
      <div class="pop__opened">
        <p class="pop__place">${event.place}</p>
        <p class="pop__soon">${ctx.t('popup.soon')}</p>
        <p class="pop__hint" aria-hidden="true"></p>
      </div>
    </div>
    <button type="button" class="pop__replay">${icon('replay', 16, { strokeWidth: 1.8 })}${ctx.t('popup.replay')}</button>
  </section>`);
}

/**
 * Monta la cartolina in cima alla pagina (stessa interfaccia della porta).
 * @param {HTMLElement} host
 * @param {object} ctx
 * @param {{onOpen?: () => void}} hooks
 */
export function mountPopup(host, ctx, { onOpen } = {}) {
  const main = document.getElementById('invito') ?? host;
  main.insertAdjacentHTML('afterbegin', renderPopup(ctx));
  const pop = main.querySelector('.pop');
  const $ = (s) => pop.querySelector(s);
  const toggle = $('.pop__toggle');
  const tilt = $('.pop__tilt');
  const openLabel = toggle.getAttribute('aria-label');
  const reduced = ctx.reducedMotion;
  const hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduced) pop.classList.add('is-reduced');
  const move = reduced ? '' : ctx.t(hover ? 'popup.hintMouse' : 'popup.hintTilt');
  $('.pop__hint').textContent = [move, ctx.t('popup.hintClose')].filter(Boolean).join(' · ');

  let state = 'closed';
  let timer = 0;
  let first = true;
  const go = (next, ms, then) => {
    state = next;
    pop.dataset.state = next;
    clearTimeout(timer);
    if (ms) timer = setTimeout(then, ms);
  };

  const open = () => {
    if (first) { first = false; onOpen?.(); }
    navigator.vibrate?.(8);
    askGyro();
    pop.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', ctx.t('popup.close'));
    go('opening', reduced ? 700 : 2700, () => { go('open'); pop.classList.add('is-live'); });
  };
  const close = (again) => {
    base = null; aim(0, 0);
    pop.classList.remove('is-open', 'is-live');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', openLabel);
    go('closing', reduced ? 600 : 1700, () => { go('closed'); if (again) open(); });
  };
  toggle.addEventListener('click', () => { if (state === 'open') close(false); else if (state === 'closed') open(); });
  $('.pop__replay').addEventListener('click', () => { if (state !== 'open') return; toggle.focus({ preventScroll: true }); close(true); });

  // ---------- inclinazione da aperta ----------
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  const cur = { x: 0, y: 0 };
  const to = { x: 0, y: 0 };
  let raf = 0; let base = null; let asked = false;
  function step() {
    cur.x += (to.x - cur.x) * 0.12;
    cur.y += (to.y - cur.y) * 0.12;
    tilt.style.transform = `rotateX(${(cur.y * -7).toFixed(2)}deg) rotateY(${(cur.x * 11).toFixed(2)}deg)`;
    raf = Math.abs(to.x - cur.x) + Math.abs(to.y - cur.y) > 0.004 ? requestAnimationFrame(step) : 0;
  }
  function aim(x, y) {
    to.x = x; to.y = y;
    raf ||= requestAnimationFrame(step);
  }
  function onOrientation(e) {
    if (state !== 'open' || e.beta == null || e.gamma == null) return;
    base ??= { b: e.beta, g: e.gamma };
    aim(clamp((e.gamma - base.g) / 22), clamp((e.beta - base.b) / 22));
  }
  function askGyro() {
    const D = window.DeviceOrientationEvent;
    if (asked || reduced || !D) return;
    asked = true;
    const listen = () => addEventListener('deviceorientation', onOrientation);
    // iOS: il permesso si chiede solo dentro un tocco.
    if (typeof D.requestPermission === 'function') D.requestPermission().then((s) => { if (s === 'granted') listen(); }).catch(() => {});
    else listen();
  }
  if (hover && !reduced) {
    pop.addEventListener('mousemove', (e) => {
      if (state !== 'open') return;
      const r = pop.getBoundingClientRect();
      aim(clamp(((e.clientX - r.left) / r.width) * 2 - 1), clamp(((e.clientY - r.top) / r.height) * 2 - 1));
    });
    pop.addEventListener('mouseleave', () => { if (state === 'open') aim(0, 0); });
  }
  return pop;
}
