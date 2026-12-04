// Gratta e scopri su canvas 2D.
// Patina disegnata sul canvas (dimensionato con devicePixelRatio), pennello
// rotondo 44 px in "destination-out", tratto morbido tra i punti.
// Al 55% grattato: la patina svanisce (500 ms, ease-out) e compaiono 5 stelline.
// touch-action: none solo sull'area, così altrove la pagina scorre.
// Movimento ridotto: nessun gesto, solo il bottone "Scopri la sorpresa".

import { animate } from '../lib/motion.js';

const W = 290;
const H = 360;
const BRUSH = 44;
const THRESHOLD = 0.55;
const ARCH = 'M0,110 C0,40 80,10 145,0 C210,10 290,40 290,110 V360 H0 Z';
const HAND = [
  'M9 11V5.5a1.5 1.5 0 0 1 3 0V11',
  'M12 10.5V9a1.5 1.5 0 0 1 3 0v2',
  'M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14.6a1.5 1.5 0 0 1 2.4-1.8L9 15',
];

function paintPatina(c, label) {
  const g = c.createLinearGradient(0, 0, W, H);
  [[0, '#EFE3CF'], [0.25, '#D2BA94'], [0.45, '#F6EEE2'], [0.65, '#C9AF87'], [0.85, '#EADCC5'], [1, '#CDB48F']].forEach(([o, col]) => g.addColorStop(o, col));
  const arch = new Path2D(ARCH);
  c.save();
  c.clip(arch);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const sheen = c.createRadialGradient(W * 0.3, H * 0.25, 0, W * 0.3, H * 0.25, H * 0.6);
  sheen.addColorStop(0, 'rgba(255,255,255,0.7)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = sheen;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(255,255,255,0.25)';
  c.lineWidth = 1;
  [[20, 360, 290, 90], [0, 330, 270, 60], [60, 360, 290, 130], [0, 290, 240, 50]].forEach(([x1, y1, x2, y2]) => {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  });
  // Fiore a 5 petali
  c.translate(145, 150);
  c.fillStyle = '#E9DCC6';
  c.strokeStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 5; i += 1) {
    c.save();
    c.rotate((i * 72 * Math.PI) / 180);
    c.beginPath(); c.ellipse(0, -12, 9, 12, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();
  }
  c.beginPath(); c.arc(0, 0, 5, 0, Math.PI * 2); c.fillStyle = '#D2BA94'; c.fill();
  c.translate(-145, -150);
  // "GRATTA QUI" e la mano
  c.fillStyle = '#46372A';
  c.font = '500 13px Jost, sans-serif';
  c.textAlign = 'center';
  if ('letterSpacing' in c) c.letterSpacing = '3.6px';
  c.fillText(label.toUpperCase(), 145, 222);
  c.translate(133, 238);
  c.strokeStyle = '#46372A';
  c.lineWidth = 1.3;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  HAND.forEach((d) => c.stroke(new Path2D(d)));
  c.restore();
}

export function mountScratch(el, s, ctx, reveal) {
  const box = el.querySelector('.scratch');
  const card = el.querySelector('.scratch__card');
  const patina = el.querySelector('.scratch__patina');
  const hint = el.querySelector('.scratch__hint');
  const progress = el.querySelector('.scratch__progress');
  const bar = el.querySelector('.scratch__bar');
  const sparkles = el.querySelectorAll('.scratch__sparkle');
  const button = el.querySelector('[data-scratch-reveal]');

  // Svelamento (gesto o bottone): dissolvenza della patina + stelline
  const celebrate = (focusCta = false) => {
    if (box.dataset.state !== 'covered') return;
    const canvas = el.querySelector('.scratch__canvas');
    const layer = canvas || patina;
    const fade = animate(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: ctx.reducedMotion ? 400 : 500, easing: 'ease-out' });
    box.dataset.state = 'revealing';
    const done = () => {
      const cta = reveal();
      if (focusCta) cta?.focus({ preventScroll: true });
      canvas?.remove();
      fade?.cancel();
    };
    if (fade) fade.onfinish = done; else done();
    if (!ctx.reducedMotion) {
      sparkles.forEach((sp, i) => animate(sp, [
        { opacity: 0, transform: 'scale(0) rotate(-30deg)' },
        { opacity: 1, transform: 'scale(1) rotate(0)' },
      ], { duration: 500, delay: 120 + i * 70, easing: 'cubic-bezier(.34,1.56,.64,1)' }));
    }
  };

  button.addEventListener('click', () => celebrate(true));

  if (ctx.reducedMotion) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'scratch__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const c = canvas.getContext('2d');
  if (!c) return;
  c.scale(dpr, dpr);

  const draw = () => {
    c.clearRect(0, 0, W, H);
    paintPatina(c, ctx.t('scratch.here'));
  };
  card.append(canvas);
  draw();
  patina.hidden = true;
  // Il testo del canvas usa Jost: ridisegna quando il font è pronto, se non si è ancora grattato
  let touched = false;
  document.fonts?.load('500 13px Jost').then(() => { if (!touched) draw(); });

  // Superficie grattata calcolata su una griglia di celle dentro l'arco:
  // nessuna lettura dei pixel (getImageData è lenta sui telefoni economici).
  const CELL = 8;
  const archPath = new Path2D(ARCH);
  const cells = [];
  for (let y = CELL / 2; y < H; y += CELL) {
    for (let x = CELL / 2; x < W; x += CELL) {
      if (c.isPointInPath(archPath, x * dpr, y * dpr)) cells.push({ x, y, done: false });
    }
  }
  const total = cells.length;
  let cleared = 0;
  const R2 = (BRUSH / 2) ** 2;
  const markSegment = (a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy || 1;
    for (const cell of cells) {
      if (cell.done) continue;
      const t = Math.max(0, Math.min(1, ((cell.x - a.x) * dx + (cell.y - a.y) * dy) / len2));
      const px = a.x + t * dx - cell.x;
      const py = a.y + t * dy - cell.y;
      if (px * px + py * py <= R2) { cell.done = true; cleared += 1; }
    }
  };

  let last = null;
  let drawing = false;
  let checkTimer = null;
  let shownHalf = false;

  const pointAt = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const stroke = (from, to) => {
    markSegment(from, to);
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = BRUSH;
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.lineTo(to.x, to.y);
    c.stroke();
    c.restore();
  };

  const check = () => {
    checkTimer = null;
    if (box.dataset.state !== 'covered') return;
    const ratio = cleared / total;
    progress.hidden = false;
    bar.style.setProperty('--p', Math.min(1, ratio / THRESHOLD).toFixed(3));
    progress.setAttribute('aria-label', ctx.t('scratch.progress', { percent: Math.round(ratio * 100) }));
    if (!shownHalf && ratio > 0.12) {
      shownHalf = true;
      hint.textContent = s.hintHalf;
      card.setAttribute('aria-label', card.dataset.labelHalf);
    }
    if (ratio >= THRESHOLD) celebrate();
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (box.dataset.state !== 'covered') return;
    touched = true;
    drawing = true;
    canvas.setPointerCapture?.(e.pointerId);
    last = pointAt(e);
    stroke(last, { x: last.x + 0.1, y: last.y + 0.1 });
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing || box.dataset.state !== 'covered') return;
    const events = e.getCoalescedEvents?.() ?? [e];
    events.forEach((ev) => {
      const p = pointAt(ev);
      stroke(last, p);
      last = p;
    });
    if (!checkTimer) checkTimer = setTimeout(check, 120);
  });
  const end = () => {
    if (!drawing) return;
    drawing = false;
    clearTimeout(checkTimer);
    check();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
}
