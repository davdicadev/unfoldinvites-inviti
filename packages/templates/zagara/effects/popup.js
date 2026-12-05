// Save the Date 3D Pop-Up Zagara (storyboard di Claude Design, ≈2,1 s).
// In cima alla pagina: la busta dipinta. Al tocco la busta si solleva attorno al bordo superiore
// e svanisce (0–650), il biglietto si apre (il piano ruota da 180° a 90°, 400–1300) e gli strati
// si alzano uno dopo l'altro con un piccolo rimbalzo: il paese, le barche, il cartiglio con i nomi
// e, davanti, i rami di limone. Sullo sfondo la baia si muove (video in loop).
// A riposo il biglietto si inclina fino a 6°: giroscopio del telefono, poi dito o mouse,
// altrimenti una lenta oscillazione automatica. "Rivedi" richiude e riapre.
// Movimento ridotto: dissolvenza di 400 ms, niente inclinazione, niente video.

import { html, toString } from '../../madreperla/lib/html.js';
import { animate, finished } from '../../madreperla/lib/motion.js';
import { bindCalendarButtons } from '../../madreperla/lib/links.js';
import { icon } from '../lib/ornaments.js';
import { canPlayVideo, makeVideo } from '../lib/media.js';
import { longNames } from '../lib/names.js';
import { nameSpans } from '../sections/common.js';

const RISE = 'cubic-bezier(.22,1.25,.36,1)';
const LAYERS = [
  // classe, profondità (px a piano largo 320), ritardo
  ['paese', 40, 350],
  ['barche', 95, 450],
  ['tag', 140, 650],
  ['limoni', 185, 550],
];
const MAX = 6;

export function renderPopup(ctx) {
  const { couple, event, envelope } = ctx.content;
  const d = ctx.fmt.dateLong(event.start);
  return toString(html`<section class="pop${longNames(couple) ? ' pop--long' : ''}" data-state="closed" aria-label="${envelope?.eyebrow || 'Save the date'}">
    <div class="band" aria-hidden="true"></div>
    <header class="pop__head">
      <p class="lbl">${d}</p>
      <p class="pop__place">${event.city || event.place}</p>
    </header>
    <div class="pop__area">
      <div class="pop__stage" role="img" aria-label="${ctx.t('popup.sceneAlt', { names: `${couple.partner1} & ${couple.partner2}` })}">
        <div class="pop__card">
          <div class="pop__wall"></div>
          <div class="pop__floor"><div class="pop__floor-in"></div><div class="pop__floor-out"></div></div>
          ${LAYERS.map(([name, z, delay]) => html`<div class="pop__layer pop__layer--${name}" style="--z:${z}px" data-delay="${delay}">
            ${name === 'tag' ? html`<div class="pop__tag"><p class="lbl">${envelope?.eyebrow || 'Save the date'}</p><p class="pop__tag-names">${nameSpans(couple, html` &amp; `)}</p><p class="pop__tag-date">${ctx.fmt.dateNumeric(event.start)}</p></div>` : html`<div class="pop__img"></div>`}
          </div>`)}
        </div>
      </div>
      <div class="pop__env" aria-hidden="true">
        <p class="lbl pop__env-lbl">${envelope?.eyebrow || 'Save the date'}</p>
        <p class="pop__env-names">${nameSpans(couple, html` &amp; `)}</p>
      </div>
      <button type="button" class="pop__toggle" aria-expanded="false" aria-label="${ctx.t('popup.open')}"></button>
      <p class="pop__hint" aria-hidden="true"><span>${envelope?.hint || ''}</span></p>
    </div>
    <div class="btn-row pop__after" hidden>
      <button type="button" class="btn btn--solid pop__cal">${icon('calendar')}${ctx.t('actions.calendar')}</button>
      <button type="button" class="btn btn--line pop__replay">${icon('replay')}${ctx.t('actions.replay')}</button>
    </div>
    <a class="pop__scroll" href="#cover">${ctx.t('popup.scroll')}${icon('arrow-down', 18, { strokeWidth: 1.3 })}</a>
  </section>`);
}

/**
 * Monta il biglietto pop-up in cima alla pagina (stessa interfaccia della busta).
 * @param {HTMLElement} host
 * @param {object} ctx
 * @param {{onOpen?: () => void}} hooks
 */
export function mountPopup(host, ctx, { onOpen } = {}) {
  const main = document.getElementById('invito') ?? host;
  main.insertAdjacentHTML('afterbegin', renderPopup(ctx));
  const pop = main.querySelector('.pop');
  const $ = (s) => pop.querySelector(s);
  const card = $('.pop__card');
  const floor = $('.pop__floor');
  const stage = $('.pop__stage');
  const env = $('.pop__env');
  const toggle = $('.pop__toggle');
  const after = $('.pop__after');
  const layers = [...pop.querySelectorAll('.pop__layer')];
  const reduced = ctx.reducedMotion || typeof pop.animate !== 'function';
  if (reduced) pop.classList.add('is-reduced');

  // Il calendario del biglietto usa lo stesso evento del bottone della copertina.
  const ics = document.querySelector('#invito [data-ics]');
  if (ics) $('.pop__cal').dataset.ics = ics.dataset.ics;
  else $('.pop__cal').remove();
  bindCalendarButtons(pop);

  let video = null;
  if (!reduced && canPlayVideo()) {
    video = makeVideo('baia-loop', { loop: true, cls: 'pop__video' });
    $('.pop__wall').append(video);
  }

  // Le profondità sono pensate per un biglietto largo 320 px: si scalano con la larghezza reale.
  const scaleDepth = () => {
    const k = stage.clientWidth / 320 || 1;
    layers.forEach((l, i) => l.style.setProperty('--zz', `${Math.round(LAYERS[i][1] * k)}px`));
  };
  scaleDepth();
  addEventListener('resize', scaleDepth);
  const layerT = (deg) => `translateZ(var(--zz)) rotateX(${deg}deg)`;

  let anims = [];
  let state = 'closed';
  const anim = (el, kf, o) => { const a = animate(el, kf, { fill: 'both', ...o }); if (a) anims.push(a); return finished(a); };

  const setOpenStyles = (open) => {
    floor.style.transform = `rotateX(${open ? 90 : 180}deg)`;
    layers.forEach((l) => { l.style.transform = layerT(open ? 0 : -90); });
  };

  const closed = () => {
    anims.forEach((a) => a.cancel()); anims = [];
    state = 'closed';
    pop.dataset.state = 'closed';
    setOpenStyles(false);
    env.style.visibility = '';
    stage.style.opacity = '0';
    card.style.transform = '';
    after.hidden = true;
    toggle.hidden = false;
    toggle.setAttribute('aria-expanded', 'false');
    video?.pause();
    base = null;
  };

  const settled = () => {
    setOpenStyles(true);
    anims.forEach((a) => a.cancel()); anims = [];
    env.style.visibility = 'hidden';
    stage.style.opacity = '1';
    state = 'open';
    pop.dataset.state = 'open';
    toggle.setAttribute('aria-expanded', 'true');
    toggle.hidden = true;
    after.hidden = false;
    if (video) video.play().catch(() => {});
  };

  let first = true;
  const open = async () => {
    if (state !== 'closed') return;
    state = 'opening';
    pop.dataset.state = 'opening';
    if (first) { first = false; onOpen?.(); }
    askGyro();
    navigator.vibrate?.(8);
    stage.style.opacity = '1';
    if (reduced) {
      await Promise.all([anim(env, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 }), anim(stage, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 })]);
      settled();
      return;
    }
    const lift = anim(env, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-35%) rotateX(70deg)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.5,0,.7,.4)' });
    const unfold = anim(floor, [{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(90deg)' }], { duration: 900, delay: 400, easing: 'cubic-bezier(.3,.1,.25,1)' });
    const rises = layers.map((l) => anim(l, [{ transform: layerT(-90) }, { transform: layerT(0) }], { duration: 700, delay: 400 + Number(l.dataset.delay), easing: RISE }));
    await Promise.all([lift, unfold, ...rises]);
    if (state === 'opening') settled();
  };

  toggle.addEventListener('click', open);
  $('.pop__replay').addEventListener('click', () => {
    closed();
    requestAnimationFrame(() => requestAnimationFrame(open));
    toggle.focus({ preventScroll: true });
  });
  document.addEventListener('unfold:replay', () => { pop.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); closed(); setTimeout(open, reduced ? 0 : 500); });

  // ---------- inclinazione a riposo ----------
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  let tx = 0; let ty = 0; let cx = 0; let cy = 0; let lastPointer = -1e9; let gyroOn = false; let gyroAsked = false; let base = null;

  function onOrientation(e) {
    if (e.beta == null || e.gamma == null) return;
    if (!base) base = { b: e.beta, g: e.gamma };
    base.b += (e.beta - base.b) * 0.005;
    base.g += (e.gamma - base.g) * 0.005;
    tx = clamp((e.gamma - base.g) / 20);
    ty = clamp((e.beta - base.b) / 20);
    gyroOn = true;
  }
  function askGyro() {
    if (gyroAsked || reduced) return;
    gyroAsked = true;
    const D = window.DeviceOrientationEvent;
    if (!D) return;
    if (typeof D.requestPermission === 'function') {
      // iOS: il permesso si chiede solo dentro un tocco.
      D.requestPermission().then((s) => { if (s === 'granted') addEventListener('deviceorientation', onOrientation); }).catch(() => {});
    } else {
      addEventListener('deviceorientation', onOrientation);
    }
  }

  const area = $('.pop__area');
  area.addEventListener('pointermove', (e) => {
    if (gyroOn) return;
    const r = area.getBoundingClientRect();
    tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2);
    ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2);
    lastPointer = performance.now();
  });
  area.addEventListener('pointerleave', () => { if (!gyroOn) { tx = 0; ty = 0; lastPointer = -1e9; } });

  let visible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (video && state === 'open') { if (visible) video.play().catch(() => {}); else video.pause(); }
    }).observe(pop);
  }

  function tiltLoop(t) {
    requestAnimationFrame(tiltLoop);
    if (state !== 'open' || reduced || !visible) { cx = 0; cy = 0; if (state !== 'open') card.style.transform = ''; return; }
    let gx = tx;
    let gy = ty;
    if (!gyroOn && t - lastPointer >= 2500) { gx = Math.sin(t / 2600) / 3; gy = Math.sin(t / 3700) / 4; }
    cx += (gx - cx) * 0.08;
    cy += (gy - cy) * 0.08;
    card.style.transform = `rotateX(${(-16 - cy * MAX).toFixed(2)}deg) rotateY(${(cx * MAX).toFixed(2)}deg)`;
  }
  if (!reduced) requestAnimationFrame(tiltLoop);

  closed();
  return pop;
}
