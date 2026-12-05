// Save the Date 3D Pop-Up: in cima alla pagina c'è la busta di carta chiusa. Al tocco la busta
// si solleva (ruota attorno al bordo superiore verso l'ospite e sparisce) e il biglietto si apre:
// la scena si inclina e gli strati si alzano dal piano. Un altro tocco lo richiude, al contrario.
// Si apre e si chiude quante volte si vuole; sotto, scorrendo, ci sono le sezioni della pagina.
//
// Apertura (≈1,4 s):   0–650 la busta si solleva · 250–1100 la scena si inclina ·
//                      350–1400 gli strati si alzano uno dopo l'altro (arco, rose, nomi)
// Chiusura (≈1,1 s):   0–710 gli strati si ripiegano (prima i nomi) · 420–1070 la busta ricade
// Tutto il movimento sta nelle transizioni CSS (styles/popup.css): un tocco a metà strada
// inverte il movimento da dove si trova, senza salti.
// Movimento ridotto: busta e biglietto aperto si scambiano con una dissolvenza.
//
// Inclinazione: il biglietto segue il telefono (giroscopio) o il mouse sul desktop, di pochi gradi.
// Gli strati stanno a profondità diverse, quindi scorrono l'uno sull'altro come carta vera.
// Su iPhone il permesso del giroscopio si chiede al primo tocco (Safari lo vuole dentro un gesto).
// Spenta con il movimento ridotto e quando il biglietto non è sullo schermo.

import { html, raw, toString } from '../lib/html.js';
import { icon, roseRelief } from '../lib/ornaments.js';
import { waxSeal } from '../lib/wax.js';
import { archPath } from '../lib/arch.js';
import { longNames } from '../lib/names.js';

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

// Bordi della busta: righe chiare e scure sulle pieghe, come sulla busta dell'invito.
const ENVELOPE_LINES = `<svg class="pop__env-lines" viewBox="0 0 100 128" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<path d="M0,128 L50,70 L100,128" fill="none" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
<path d="M0,128 L50,70.6 L100,128" fill="none" stroke="#B9A688" stroke-opacity="0.45" stroke-width="1" vector-effect="non-scaling-stroke"/>
<path d="M0,1.2 L50,77.6 L100,1.2" fill="none" stroke="#9C8A70" stroke-opacity="0.45" stroke-width="1" vector-effect="non-scaling-stroke"/>
<path d="M0,0.6 L50,77 L100,0.6" fill="none" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
</svg>`;

export function renderPopup(ctx) {
  const { couple, event, envelope } = ctx.content;
  return toString(html`<section class="sec pop${longNames(couple) ? ' pop--long' : ''}" data-state="closed" aria-label="${envelope.eyebrow}">
    <div class="pop__stage">
      <div class="pop__tilt"><div class="pop__scene" aria-hidden="true">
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
        <div class="pop__env">
          <div class="carta pop__env-paper"></div>
          <div class="carta pop__env-piece pop__env-piece--l"><i></i></div>
          <div class="carta pop__env-piece pop__env-piece--r"><i></i></div>
          <div class="carta pop__env-piece pop__env-piece--b"><i></i></div>
          <div class="pop__env-cast"><i></i><i></i><i></i></div>
          <div class="pop__env-flap"><div class="carta"></div><i></i></div>
          ${raw(ENVELOPE_LINES)}
          <div class="pop__env-names">
            <p class="lbl">${envelope.eyebrow}</p>
            <p class="pop__env-name">${couple.partner1}</p>
            <p class="pop__env-and">&amp;</p>
            <p class="pop__env-name">${couple.partner2}</p>
          </div>
          ${waxSeal(couple, 'pop__seal')}
          <p class="lbl pop__env-date">${ctx.fmt.dateNumeric(event.start)} · ${event.place}</p>
        </div>
      </div></div>
      <button type="button" class="pop__toggle" aria-expanded="false" aria-label="${ctx.t('popup.open')}"></button>
    </div>
    <p class="pop__hint" aria-hidden="true">${icon('hand', 22, { strokeWidth: 1.3 })}<span class="pop__hint-open">${envelope.hint}</span><span class="pop__hint-close">${ctx.t('popup.hintClose')}</span></p>
    <a class="pop__scroll" href="#cover">${ctx.t('popup.scroll')}${icon('arrow-down', 18, { strokeWidth: 1.3 })}</a>
  </section>`);
}

/**
 * Monta il biglietto pop-up in cima alla pagina (stessa interfaccia della busta).
 * La pagina resta scorrevole: il biglietto è la prima "sezione".
 * @param {HTMLElement} host
 * @param {object} ctx
 * @param {{onOpen?: () => void}} hooks
 */
export function mountPopup(host, ctx, { onOpen } = {}) {
  const main = document.getElementById('invito');
  const holder = main ?? host;
  holder.insertAdjacentHTML('afterbegin', renderPopup(ctx));
  const pop = holder.querySelector('.pop');
  const $ = (s) => pop.querySelector(s);
  const toggle = $('.pop__toggle');
  if (ctx.reducedMotion) pop.classList.add('is-reduced');

  // Disegni e profondità che dipendono dalle misure del biglietto.
  const layout = () => {
    const wall = $('.pop__wall');
    const arch = $('.pop__layer--arch');
    if (wall.clientWidth) $('.pop__wall-print').innerHTML = wallPrint(wall.clientWidth, wall.clientHeight);
    if (arch.clientWidth) arch.innerHTML = archCutout(arch.clientWidth, arch.clientHeight);
    const D = $('.pop__floor').clientHeight;
    pop.querySelectorAll('.pop__layer').forEach((l) => l.style.setProperty('--z', `${Math.round(Number(l.dataset.depth) * D)}px`));
  };
  layout();
  addEventListener('resize', layout);

  const tilt = ctx.reducedMotion ? null : mountTilt(pop);
  if (!tilt && /[?&]prova\b/.test(location.search)) {
    mountProbe(pop)({ permission: 'inclinazione spenta: il telefono chiede movimento ridotto' });
  }

  let first = true;
  toggle.addEventListener('click', () => {
    tilt?.askPermission();
    const open = pop.dataset.state !== 'open';
    pop.dataset.state = open ? 'open' : 'closed';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', ctx.t(open ? 'popup.close' : 'popup.open'));
    if (open && first) {
      // La musica parte al primo tocco: i browser la permettono solo dentro un gesto
      first = false;
      onOpen?.();
      pop.classList.add('was-opened');
    }
    navigator.vibrate?.(8);
  });

  return pop;
}

const MAX_X = 7; // gradi, avanti e indietro
const MAX_Y = 10; // gradi, a destra e a sinistra
const clamp = (v) => Math.max(-1, Math.min(1, v));

/**
 * Inclina il biglietto seguendo il giroscopio (telefono) o il mouse (desktop).
 * I valori grezzi diventano un bersaglio in [-1, 1]; un ciclo rAF lo insegue con uno smorzamento
 * e si ferma da solo quando il biglietto è fermo, per non consumare batteria.
 * @param {HTMLElement} pop
 */
function mountTilt(pop) {
  const el = pop.querySelector('.pop__tilt');
  const target = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let raf = 0;
  let visible = true;
  let base = null; // posizione del telefono alla prima lettura: è la posizione "dritta"

  const frame = () => {
    now.x += (target.x - now.x) * 0.08;
    now.y += (target.y - now.y) * 0.08;
    el.style.setProperty('--tilt-x', `${(now.x * MAX_X).toFixed(2)}deg`);
    el.style.setProperty('--tilt-y', `${(now.y * MAX_Y).toFixed(2)}deg`);
    const still = Math.abs(target.x - now.x) < 0.002 && Math.abs(target.y - now.y) < 0.002;
    raf = still ? 0 : requestAnimationFrame(frame);
  };
  const aim = (x, y) => {
    target.x = clamp(x);
    target.y = clamp(y);
    if (!raf && visible) raf = requestAnimationFrame(frame);
  };

  // Mouse: solo con un puntatore vero (non il dito, che sul telefono tocca e scorre)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const stage = pop.querySelector('.pop__stage');
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect();
      aim(-((e.clientY - r.top) / r.height - 0.5) * 1.6, ((e.clientX - r.left) / r.width - 0.5) * 1.6);
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => aim(0, 0));
  }

  // Giroscopio: beta = avanti/indietro, gamma = destra/sinistra (scambiati in orizzontale).
  // Come in Zagara: 20° di telefono = inclinazione piena; la posizione "dritta" segue lentamente
  // il modo in cui l'ospite tiene il telefono, così si ricentra da sola.
  const probe = /[?&]prova\b/.test(location.search) ? mountProbe(pop) : null;
  let events = 0;
  const onOrient = (e) => {
    if (e.beta == null || e.gamma == null) return; // i desktop mandano un evento vuoto
    events += 1;
    const angle = Number(screen.orientation?.angle ?? globalThis.orientation ?? 0);
    let fb = e.beta;
    let lr = e.gamma;
    if (angle === 90) [fb, lr] = [-e.gamma, e.beta];
    else if (angle === -90 || angle === 270) [fb, lr] = [e.gamma, -e.beta];
    base ??= { fb, lr };
    base.fb += (fb - base.fb) * 0.004;
    base.lr += (lr - base.lr) * 0.004;
    aim(-(fb - base.fb) / 20, (lr - base.lr) / 20);
    probe?.({ events, beta: e.beta, gamma: e.gamma, angle });
  };
  const DOE = globalThis.DeviceOrientationEvent;
  const needsPermission = typeof DOE?.requestPermission === 'function';
  let listening = false;
  const listen = () => {
    if (listening) return;
    listening = true;
    addEventListener('deviceorientation', onOrient);
  };
  let permission = !DOE ? 'non supportato' : needsPermission ? 'da chiedere' : 'non serve';
  probe?.({ permission });
  if (DOE && !needsPermission) listen();

  // Fermo quando il biglietto esce dallo schermo
  if ('IntersectionObserver' in globalThis) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    }).observe(pop);
  }

  return {
    /** Su iPhone il giroscopio va chiesto dentro un tocco; altrove non serve. */
    askPermission() {
      if (!needsPermission || listening || permission === 'chiesto') return;
      permission = 'chiesto';
      probe?.({ permission });
      // Va chiamata dentro il tocco, prima di qualunque attesa
      DOE.requestPermission()
        .then((r) => {
          permission = r;
          probe?.({ permission });
          if (r === 'granted') listen();
        })
        .catch((err) => {
          permission = `errore: ${err?.name ?? err}`;
          probe?.({ permission });
        });
    },
  };
}

/** Pannellino di prova (solo con ?prova nell'indirizzo): mostra se il giroscopio manda dati. */
function mountProbe(pop) {
  const box = document.createElement('pre');
  box.className = 'pop__probe';
  pop.append(box);
  const state = { permission: '', events: 0, beta: 0, gamma: 0, angle: 0, reducedMotion: false };
  return (patch) => {
    Object.assign(state, patch);
    box.textContent = `permesso: ${state.permission}\neventi: ${state.events}\nbeta: ${Number(state.beta).toFixed(1)}  gamma: ${Number(state.gamma).toFixed(1)}\nrotazione schermo: ${state.angle}`;
  };
}
