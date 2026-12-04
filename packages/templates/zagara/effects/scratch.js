// Gratta e scopri su tre dischi: ognuno ha un suo canvas con la pellicola dorata dei limoni
// (assets/art/gratta.webp). Pennello rotondo 26 px in "destination-out"; quando un disco è
// grattato al 55% la pellicola svanisce (400 ms). Scoperti tutti e tre: la data, il bottone del
// calendario e una pioggia di petali di zagara. touch-action: none solo sui dischi.
// Movimento ridotto: niente gesto, resta la pellicola disegnata in CSS e "Mostra senza grattare".

import { animate } from '../../madreperla/lib/motion.js';
import { asset } from '../lib/media.js';
import { petals } from '../lib/petals.js';

const BRUSH = 26;
const THRESHOLD = 0.55;

function loadFoil() {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = asset('assets/art/gratta.webp');
  });
}

function paintFoil(c, size, img) {
  c.save();
  c.beginPath();
  c.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  c.clip();
  if (img) c.drawImage(img, 0, 0, size, size);
  else { c.fillStyle = '#E9C65A'; c.fillRect(0, 0, size, size); }
  c.restore();
}

export function mountScratch(el, s, ctx, reveal) {
  const box = el.querySelector('.scr');
  const hint = el.querySelector('.scr__hint');
  const button = el.querySelector('[data-scratch-reveal]');
  const discs = [...el.querySelectorAll('[data-disc]')];

  const celebrate = (focusCta = false) => {
    if (box.dataset.state !== 'covered') return;
    box.dataset.state = 'revealing';
    const layers = el.querySelectorAll('.disc canvas, .disc__cover');
    const fades = [...layers].map((l) => animate(l, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-out' }));
    const done = () => {
      const cta = reveal();
      if (focusCta) cta?.focus({ preventScroll: true });
      if (!ctx.reducedMotion) petals(el.querySelector('.petals'), 16);
    };
    if (fades[0]) fades[0].onfinish = done; else done();
  };

  button.addEventListener('click', () => celebrate(true));
  if (ctx.reducedMotion) return;

  loadFoil().then((img) => {
    let left = discs.length;
    let shownHalf = false;
    discs.forEach((disc) => {
      const cover = disc.querySelector('.disc__cover');
      const size = disc.querySelector('.disc__face').clientWidth || 100;
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.className = 'disc__canvas';
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      const c = canvas.getContext('2d');
      if (!c) return;
      c.scale(dpr, dpr);
      paintFoil(c, size, img);
      cover.after(canvas);
      cover.hidden = true;

      // Superficie grattata su una griglia di celle dentro il cerchio (niente getImageData).
      const CELL = 6;
      const R = size / 2;
      const cells = [];
      for (let y = CELL / 2; y < size; y += CELL) {
        for (let x = CELL / 2; x < size; x += CELL) {
          if ((x - R) ** 2 + (y - R) ** 2 <= R * R) cells.push({ x, y, done: false });
        }
      }
      let cleared = 0;
      let open = false;
      const R2 = (BRUSH / 2 + 1) ** 2;
      const mark = (a, b) => {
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
      const pointAt = (e) => {
        const r = canvas.getBoundingClientRect();
        return { x: ((e.clientX - r.left) / r.width) * size, y: ((e.clientY - r.top) / r.height) * size };
      };
      const stroke = (a, b) => {
        mark(a, b);
        c.save();
        c.globalCompositeOperation = 'destination-out';
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.lineWidth = BRUSH;
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
        c.restore();
      };
      const check = () => {
        if (open || box.dataset.state !== 'covered') return;
        const ratio = cleared / cells.length;
        if (!shownHalf && ratio > 0.15 && s.hintHalf) { shownHalf = true; hint.textContent = s.hintHalf; }
        if (ratio < THRESHOLD) return;
        open = true;
        disc.classList.add('is-open');
        const fade = animate(canvas, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-out' });
        const gone = () => { canvas.remove(); };
        if (fade) fade.onfinish = gone; else gone();
        left -= 1;
        if (left === 0) setTimeout(() => celebrate(false), 420);
      };

      let last = null;
      let drawing = false;
      canvas.addEventListener('pointerdown', (e) => {
        if (open || box.dataset.state !== 'covered') return;
        drawing = true;
        canvas.setPointerCapture?.(e.pointerId);
        last = pointAt(e);
        stroke(last, { x: last.x + 0.1, y: last.y + 0.1 });
        e.preventDefault();
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        (e.getCoalescedEvents?.() ?? [e]).forEach((ev) => {
          const p = pointAt(ev);
          stroke(last, p);
          last = p;
        });
        check();
      });
      const end = () => { if (drawing) { drawing = false; check(); } };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      canvas.addEventListener('lostpointercapture', end);
    });
  });
}
