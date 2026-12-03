// Gratta e scopri su canvas 2D: la maiolica (tessera 58 px) dentro un cerchio di 290 px.
// Pennello rotondo 30 px in "destination-out". Al 60% grattato la maiolica svanisce
// (400 ms) e cadono 8 petali di bouganville. touch-action: none solo sul cerchio.
// Movimento ridotto: niente gesto, la maiolica resta in SVG e c'è "Mostra subito la data".

import { animate } from '../../madreperla/lib/motion.js';
import { TILE } from '../lib/ornaments.js';

const SIZE = 290;
const BRUSH = 30;
const THRESHOLD = 0.6;

function paintTiles(c) {
  const s = TILE.size;
  const tile = document.createElement('canvas');
  const dpr = c.getTransform().a || 1;
  tile.width = Math.round(s * dpr);
  tile.height = Math.round(s * dpr);
  const t = tile.getContext('2d');
  t.scale(dpr, dpr);
  t.fillStyle = TILE.ground;
  t.fillRect(0, 0, s, s);
  t.fillStyle = TILE.light;
  t.fill(new Path2D(TILE.star));
  t.fill(new Path2D(TILE.corners));
  t.fillStyle = TILE.ground;
  t.beginPath(); t.arc(29, 29, 6, 0, Math.PI * 2); t.fill();
  t.strokeStyle = TILE.ground;
  t.lineWidth = 2;
  t.stroke(new Path2D(TILE.ticks));

  c.save();
  c.beginPath();
  c.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, Math.PI * 2);
  c.clip();
  const pattern = c.createPattern(tile, 'repeat');
  pattern.setTransform?.(new DOMMatrix().scale(1 / dpr));
  c.fillStyle = pattern;
  c.fillRect(0, 0, SIZE, SIZE);
  c.strokeStyle = 'rgba(247,244,238,.7)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 7, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

export function mountScratch(el, s, ctx, reveal) {
  const box = el.querySelector('.scr');
  const card = el.querySelector('.scr__card');
  const cover = el.querySelector('.scr__cover');
  const hint = el.querySelector('.scr__hint');
  const progress = el.querySelector('.scr__progress');
  const bar = el.querySelector('.scr__bar');
  const button = el.querySelector('[data-scratch-reveal]');

  const celebrate = (focusCta = false) => {
    if (box.dataset.state !== 'covered') return;
    box.dataset.state = 'revealing';
    const layer = el.querySelector('.scr__canvas') || cover;
    const fade = animate(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-out' });
    const done = () => {
      const cta = reveal();
      if (focusCta) cta?.focus({ preventScroll: true });
      el.querySelector('.scr__canvas')?.remove();
      cover.hidden = true;
      fade?.cancel();
    };
    if (fade) fade.onfinish = done; else done();
    if (!ctx.reducedMotion) box.classList.add('is-celebrating');
  };

  button.addEventListener('click', () => celebrate(true));
  if (ctx.reducedMotion) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'scr__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(SIZE * dpr);
  canvas.height = Math.round(SIZE * dpr);
  const c = canvas.getContext('2d');
  if (!c) return;
  c.scale(dpr, dpr);
  paintTiles(c);
  card.append(canvas);
  cover.hidden = true;

  // Superficie grattata su una griglia di celle dentro il cerchio (niente getImageData).
  const CELL = 8;
  const R = SIZE / 2;
  const cells = [];
  for (let y = CELL / 2; y < SIZE; y += CELL) {
    for (let x = CELL / 2; x < SIZE; x += CELL) {
      if ((x - R) ** 2 + (y - R) ** 2 <= R * R) cells.push({ x, y, done: false });
    }
  }
  const total = cells.length;
  let cleared = 0;
  const R2 = (BRUSH / 2 + 2) ** 2;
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
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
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
    if (!shownHalf && ratio > 0.15) {
      shownHalf = true;
      if (s.hintHalf) hint.textContent = s.hintHalf;
      card.setAttribute('aria-label', card.dataset.labelHalf);
    }
    if (ratio >= THRESHOLD) celebrate();
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (box.dataset.state !== 'covered') return;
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
