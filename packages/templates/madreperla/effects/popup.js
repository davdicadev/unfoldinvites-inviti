// Save the Date 3D Pop-Up: un biglietto che si apre e i cui strati si alzano dalla pagina.
// Template provvisorio (fase 8), nello stile di Madreperla, in attesa dello storyboard di Claude Design.
//
// Sequenza (≈3,6 s):
//   0–200      tocco: il sigillo si schiaccia, l'anello sparisce
//   200–1300   la copertina si abbatte verso l'ospite e diventa il piano del biglietto · musica
//   400–2300   la scena si inclina e gli strati si alzano uno dopo l'altro:
//              arco (in fondo), rose (in mezzo), nomi e data (davanti)
//   2300–2900  pausa sul biglietto aperto
//   2900–3600  il biglietto svanisce e lascia la copertina della pagina; poi la rivelazione
// Un secondo tocco salta alla fine (dissolvenza 250 ms).
// Movimento ridotto: dissolvenza in 400 ms.

import { html, toString } from '../lib/html.js';
import { seal, icon, roseRelief } from '../lib/ornaments.js';
import { archPath } from '../lib/arch.js';
import { animate, EASE, finished, revealSequence } from '../lib/motion.js';

/** Arco ritagliato nel cartoncino: sagoma piena con la finestra ad arco (evenodd). */
function archCutout(w, h) {
  const outer = `M0,0 H${w} V${h} H0 Z`;
  const inset = w * 0.13;
  const inner = archPath(inset, h * 0.08, w - inset * 2, h * 0.92, { r: 10 });
  return `<svg class="pop__arch-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">
<path d="${outer} ${inner}" fill-rule="evenodd" fill="#FBF8F3"/>
<path d="${inner}" fill="none" stroke="#C9B89F" stroke-width="1.2"/>
<path d="${archPath(inset - 7, h * 0.08 - 7, w - inset * 2 + 14, h * 0.92 + 7, { r: 14 })}" fill="none" stroke="#E4D8C6" stroke-width="1"/>
</svg>`;
}

/** Cornice stampata all'interno del biglietto (la parete di fondo). */
function wallPrint(w, h) {
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">
<path d="${archPath(w * 0.06, h * 0.04, w * 0.88, h * 0.94, { r: 12 })}" fill="none" stroke="#D8CAB5" stroke-width="1.1"/>
</svg>`;
}

export function renderPopup(ctx) {
  const { couple, event, envelope } = ctx.content;
  return toString(html`<div class="pop" data-state="closed">
    <div class="pop__bg" aria-hidden="true"></div>
    <div class="pop__scene" aria-hidden="true">
      <div class="pop__wall"><div class="pop__wall-print"></div><p class="pop__wall-eyebrow">${envelope.eyebrow}</p></div>
      <div class="pop__floor"></div>
      <div class="pop__layer pop__layer--arch" data-depth="0.2"></div>
      <div class="pop__layer pop__layer--roses" data-depth="0.5">
        ${roseRelief('pop__rose pop__rose--l')}
        ${roseRelief('pop__rose pop__rose--r', { flipX: true })}
      </div>
      <div class="pop__layer pop__layer--names" data-depth="0.8">
        <p class="pop__name">${couple.partner1}</p>
        <p class="pop__and">&amp;</p>
        <p class="pop__name">${couple.partner2}</p>
        <p class="lbl pop__date">${ctx.fmt.dateNumeric(event.start)}</p>
      </div>
      <div class="pop__cover-pos"><div class="pop__cover">
        <div class="pop__cover-front">
          <p class="lbl pop__eyebrow">${envelope.eyebrow}</p>
          <p class="pop__cover-name">${couple.partner1}</p>
          <p class="pop__cover-and">&amp;</p>
          <p class="pop__cover-name">${couple.partner2}</p>
          <span class="pop__seal">${seal({ monogram: couple.monogram, size: 96, cls: 'seal pop__seal-svg' })}</span>
          <p class="lbl pop__cover-date">${ctx.fmt.dateNumeric(event.start)} · ${event.place}</p>
        </div>
        <div class="pop__cover-back"></div>
      </div></div>
    </div>
    <div class="pop__seal-hit">
      <span class="pop__ring" aria-hidden="true"></span>
      <button type="button" class="pop__open" aria-label="${ctx.t('envelope.open')}"></button>
    </div>
    <div class="pop__hint" aria-hidden="true">
      ${icon('hand', 22, { strokeWidth: 1.3 })}
      <p>${envelope.hint}</p>
    </div>
  </div>`);
}

function revealCover(cover, reduced) {
  const lines = cover?.querySelectorAll('[data-reveal]') ?? [];
  return revealSequence(lines, { y: 12, duration: 600, stagger: 120, reduced });
}

/**
 * Monta il biglietto pop-up sopra la pagina (stessa interfaccia della busta).
 * @param {HTMLElement} host
 * @param {object} ctx
 * @param {{onOpen?: () => void, onMusicStart?: () => void}} hooks
 */
export function mountPopup(host, ctx, { onOpen, onMusicStart } = {}) {
  host.insertAdjacentHTML('afterbegin', renderPopup(ctx));
  const pop = host.querySelector('.pop');
  const $ = (s) => pop.querySelector(s);
  document.documentElement.classList.add('is-sealed');

  const main = document.getElementById('invito');
  const cover = main?.querySelector('.sec--cover');
  main?.setAttribute('inert', '');
  main?.setAttribute('aria-hidden', 'true');

  // Disegni che dipendono dalle misure del biglietto.
  const draw = () => {
    const wall = $('.pop__wall');
    const arch = $('.pop__layer--arch');
    if (wall.clientWidth) $('.pop__wall-print').innerHTML = wallPrint(wall.clientWidth, wall.clientHeight);
    if (arch.clientWidth) arch.innerHTML = archCutout(arch.clientWidth, arch.clientHeight);
  };
  draw();

  const reduced = ctx.reducedMotion;
  const running = [];
  let state = 'closed';
  const add = (a) => { if (a) running.push(a); return a; };

  const finish = () => {
    if (state === 'done') return;
    state = 'done';
    running.forEach((a) => a?.cancel());
    pop.remove();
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
    const fade = animate(pop, [{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: 'ease-out' });
    finished(fade).then(() => { state = 'opening'; finish(); });
  };

  const open = () => {
    state = 'opening';
    pop.dataset.state = 'opening';
    onOpen?.();
    navigator.vibrate?.(10);

    if (reduced || typeof pop.animate !== 'function') {
      onMusicStart?.();
      const a = animate(pop, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-out' });
      finished(a).then(() => { finish(); revealCover(cover, true); });
      return;
    }

    // 0–200 ms · tocco sul sigillo
    add(animate($('.pop__seal'), [{ transform: 'scale(1)' }, { transform: 'scale(.92)', offset: 0.5 }, { transform: 'scale(1)' }], { duration: 200, easing: EASE.press }));
    add(animate($('.pop__ring'), [{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }));
    add(animate($('.pop__hint'), [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }));

    // 200–1300 ms · la copertina si abbatte verso l'ospite (diventa il piano del biglietto)
    const coverPanel = $('.pop__cover');
    add(animate(coverPanel, [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }], { duration: 1100, delay: 200, easing: EASE.flap, fill: 'forwards' }));
    add(animate($('.pop__cover-front'), [{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: 1100, delay: 200, fill: 'forwards' }));
    const t0 = add(animate(pop, [{}, {}], { duration: 500, fill: 'none' }));
    if (t0) t0.onfinish = () => { if (state === 'opening') onMusicStart?.(); };

    // 400–2300 ms · la scena si inclina, gli strati si alzano
    const scene = $('.pop__scene');
    add(animate(scene, [
      { transform: 'translateY(0) rotateX(0deg) scale(1)' },
      { transform: 'translateY(-4%) rotateX(16deg) scale(.94)' },
    ], { duration: 1400, delay: 400, easing: EASE.outSoft, fill: 'forwards' }));
    pop.querySelectorAll('.pop__layer').forEach((layer, i) => {
      add(animate(layer, [
        { transform: `${layer.dataset.z} rotateX(-90deg)`, opacity: 0 },
        { transform: `${layer.dataset.z} rotateX(-60deg)`, opacity: 1, offset: 0.25 },
        { transform: `${layer.dataset.z} rotateX(4deg)`, opacity: 1, offset: 0.85 },
        { transform: `${layer.dataset.z} rotateX(0deg)`, opacity: 1 },
      ], { duration: 1000, delay: 750 + i * 260, easing: EASE.outSoft, fill: 'forwards' }));
    });

    // 2900–3600 ms · il biglietto lascia il posto alla copertina della pagina
    if (cover) {
      add(animate(cover, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 700, delay: 2900, easing: EASE.cover }));
    }
    add(animate(pop, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 2900, easing: 'ease-in', fill: 'forwards' }));
    const end = add(animate(pop, [{ visibility: 'visible' }, { visibility: 'visible' }], { duration: 3600 }));
    finished(end).then(() => {
      if (state !== 'opening') return;
      finish();
      revealCover(cover, false);
    });
  };

  // Profondità degli strati: frazioni della profondità del piano, in pixel.
  const depth = () => {
    const D = $('.pop__floor').clientHeight;
    pop.querySelectorAll('.pop__layer').forEach((l) => {
      l.dataset.z = `translateZ(${Math.round(Number(l.dataset.depth) * D)}px)`;
      l.style.transform = `${l.dataset.z} rotateX(-90deg)`;
    });
  };
  depth();

  cover?.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-waiting'));
  if (cover && !reduced) cover.style.opacity = '0';

  $('.pop__open').addEventListener('click', () => {
    if (state === 'closed') open();
    else skip();
  });
  pop.addEventListener('pointerdown', (e) => {
    if (state === 'opening' && !e.target.closest('.pop__open')) skip();
  });
  addEventListener('resize', () => { if (state === 'closed') { draw(); depth(); } });

  return pop;
}
