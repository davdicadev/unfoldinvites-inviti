// Apertura di Zagara: la busta dipinta a olio sulla baia (≈6,4 s, storyboard di Claude Design).
//
// La scena (quadro 2:3) copre lo schermo come object-fit: cover.
//   0        tocco: etichette e bottone svaniscono, parte la musica
//   0–4000   il video: il lembo con le maioliche si apre
//   4000     il foglio compare dentro la busta, davanti al lembo e dietro la tasca
//   4000–5300 il foglio sale (translateY −40%) e il testo affiora
//   5300–6400 la busta scende (55%) e svanisce; il foglio viene avanti al centro (FLIP)
//   6400–6900 il foglio lascia il posto alla copertina vera (dissolvenza)
// "Salta l'animazione" o un secondo tocco portano subito alla fine (dissolvenza 300 ms).
// Movimento ridotto: dissolvenza di 400 ms, niente video. Se il video non parte, si va avanti.

import { html, toString } from '../../madreperla/lib/html.js';
import { animate, finished } from '../../madreperla/lib/motion.js';
import { icon } from '../lib/ornaments.js';
import { canPlayVideo, makeVideo } from '../lib/media.js';
import { longNames } from '../lib/names.js';
import { nameSpans } from '../sections/common.js';

const SLIDE = 'cubic-bezier(.22,.8,.3,1)';
const FLIP = 'cubic-bezier(.4,0,.2,1)';
const DROP = 'cubic-bezier(.5,0,.75,0)';

export function renderEnvelope(ctx) {
  const { couple, event, envelope } = ctx.content;
  const cover = (ctx.content.sections || []).find((s) => s?.type === 'cover') || {};
  const who = `${couple.partner1} & ${couple.partner2}`;
  return toString(html`<div class="env${longNames(couple) ? ' env--long' : ''}" data-state="closed">
    <div class="env__stage">
      <div class="env__still" aria-hidden="true"></div>
      <div class="env__sheet" aria-hidden="true">
        <div class="env__sheet-in">
          ${cover.intro ? html`<p class="env__kicker">${cover.intro}</p>` : ''}
          <p class="env__names">${nameSpans(couple, html`<span class="env__amp">&amp;</span>`)}</p>
          ${cover.outro ? html`<p class="env__line">${cover.outro}</p>` : ''}
          <p class="env__date">${ctx.fmt.dateNumeric(event.start)}</p>
          <p class="env__line">${event.place}</p>
          <div class="env__arch"></div>
        </div>
      </div>
      <div class="env__pocket" aria-hidden="true"></div>
    </div>
    <div class="env__front">
      <div class="env__title">
        ${envelope?.eyebrow ? html`<p class="lbl env__eyebrow">${envelope.eyebrow}</p>` : ''}
        <p class="env__couple">${nameSpans(couple, html` <span class="env__and">&amp;</span> `)}</p>
        <p class="env__when">${ctx.fmt.dateNumeric(event.start)}</p>
      </div>
      <button type="button" class="env__open" aria-label="${ctx.t('envelope.open', { names: who })}">${icon('hand', 28, { strokeWidth: 1.4 })}</button>
      <div class="env__foot">
        ${envelope?.hint ? html`<p class="env__hint" aria-hidden="true">${envelope.hint}</p>` : ''}
        <button type="button" class="env__skip">${ctx.t('envelope.skip')}</button>
      </div>
    </div>
  </div>`);
}

/**
 * Monta la busta sopra la pagina (stessa interfaccia della busta di Madreperla).
 * @param {HTMLElement} host
 * @param {object} ctx
 * @param {{onOpen?: () => void}} hooks
 */
export function mountEnvelope(host, ctx, { onOpen } = {}) {
  host.insertAdjacentHTML('afterbegin', renderEnvelope(ctx));
  const env = host.querySelector('.env');
  const $ = (s) => env.querySelector(s);
  const stage = $('.env__stage');
  const sheet = $('.env__sheet');
  const pocket = $('.env__pocket');
  const root = document.documentElement;
  root.classList.add('is-sealed');
  const main = document.getElementById('invito');
  main?.setAttribute('inert', '');
  main?.setAttribute('aria-hidden', 'true');

  const reduced = ctx.reducedMotion || typeof env.animate !== 'function';
  const running = [];
  const add = (a) => { if (a) running.push(a); return a; };
  let state = 'closed';
  let video = null;

  const fit = () => {
    const w = innerWidth;
    const h = innerHeight;
    // Telefono: la busta copre lo schermo. Schermo orizzontale: la busta intera, centrata.
    const sw = w / h > 0.8 ? Math.min(w, (h * 2) / 3) : Math.max(w, (h * 2) / 3);
    stage.style.width = `${sw}px`;
    stage.style.height = `${sw * 1.5}px`;
  };
  fit();
  addEventListener('resize', fit);

  // Il video si prepara subito (precaricato), ma parte solo al tocco.
  if (!reduced && canPlayVideo()) {
    video = makeVideo('apertura', { poster: 'assets/video/apertura-poster.jpg', cls: 'env__video' });
    $('.env__still').append(video);
  }

  const finish = () => {
    if (state === 'done') return;
    state = 'done';
    running.forEach((a) => a?.cancel());
    removeEventListener('resize', fit);
    video?.pause();
    env.remove();
    root.classList.remove('is-sealed');
    main?.removeAttribute('inert');
    main?.removeAttribute('aria-hidden');
    scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent('unfold:opened'));
    const h1 = main?.querySelector('h1');
    if (h1) {
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  };

  const fadeOut = (ms) => finished(add(animate(env, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' }))).then(finish);

  const skip = () => {
    if (state === 'done' || state === 'skipping') return;
    if (state === 'closed') onOpen?.();
    state = 'skipping';
    running.forEach((a) => a?.pause());
    video?.pause();
    fadeOut(300);
  };

  const playVideo = () => new Promise((resolve) => {
    if (!video) { setTimeout(resolve, 300); return; }
    let done = false;
    const end = () => { if (!done) { done = true; resolve(); } };
    video.addEventListener('ended', end, { once: true });
    video.addEventListener('error', end, { once: true });
    // Rete lenta: se il video non arriva in fretta, si va avanti senza.
    const guard = setTimeout(() => { if (video.readyState < 2) end(); }, 2500);
    video.play().then(() => clearTimeout(guard)).catch(() => { clearTimeout(guard); end(); });
    setTimeout(end, 6000);
  });

  /** Dove si posa il foglio alla fine: al centro dello schermo, come un biglietto sul tavolo. */
  const finalRect = () => {
    const pw = innerWidth;
    const ph = innerHeight;
    let w = Math.min(pw * 0.92, 560);
    let h = w * 1.5;
    if (h > ph * 0.88) { h = ph * 0.88; w = h / 1.5; }
    return { left: (pw - w) / 2, top: (ph - h) / 2, width: w };
  };

  const open = async () => {
    state = 'opening';
    env.dataset.state = 'opening';
    onOpen?.();
    navigator.vibrate?.(10);
    add(animate($('.env__front'), [{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }));
    $('.env__open').setAttribute('aria-hidden', 'true');

    if (reduced) { fadeOut(400); return; }

    // 1 · il lembo si apre (video)
    await playVideo();
    if (state !== 'opening') return;

    // 2 · il foglio esce dalla busta
    env.classList.add('is-sliding');
    add(animate(sheet.firstElementChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 150, fill: 'backwards' }));
    await finished(add(animate(sheet, [{ transform: 'translateY(0)' }, { transform: 'translateY(-40%)' }], { duration: 1300, easing: SLIDE, fill: 'forwards' })));
    if (state !== 'opening') return;

    // 3 · la busta scende, il foglio viene avanti (FLIP: si annullano le animazioni prima di misurare)
    const from = sheet.getBoundingClientRect();
    sheet.getAnimations().forEach((a) => a.cancel());
    const r = finalRect();
    env.append(sheet);
    Object.assign(sheet.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, transformOrigin: '0 0', zIndex: 3 });
    const to = sheet.getBoundingClientRect();
    const dx = from.left - to.left;
    const dy = from.top - to.top;
    const k = from.width / to.width;
    const away = [{ transform: 'none', opacity: 1 }, { transform: 'translateY(55%)', opacity: 0 }];
    add(animate($('.env__still'), away, { duration: 1100, easing: DROP, fill: 'forwards' }));
    add(animate(pocket, away, { duration: 1100, easing: DROP, fill: 'forwards' }));
    await finished(add(animate(sheet, [{ transform: `translate(${dx}px, ${dy}px) scale(${k})` }, { transform: 'none' }], { duration: 1100, easing: FLIP, fill: 'forwards' })));
    if (state !== 'opening') return;

    // 4 · il foglio diventa la copertina
    fadeOut(500);
  };

  $('.env__open').addEventListener('click', () => { if (state === 'closed') open(); else skip(); });
  $('.env__skip').addEventListener('click', skip);
  // Tutta la busta si può toccare (il bottone con la mano resta il bersaglio per tastiera e lettori).
  $('.env__front').addEventListener('click', (e) => {
    if (state === 'closed' && !e.target.closest('.env__open, .env__skip')) open();
  });
  env.addEventListener('pointerdown', (e) => {
    if (state === 'opening' && !e.target.closest('.env__open, .env__skip')) skip();
  });
  addEventListener('keydown', function onKey(e) {
    if (state === 'done') { removeEventListener('keydown', onKey); return; }
    if (e.key === 'Escape' && state === 'opening') skip();
  });
  return env;
}
