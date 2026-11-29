// Countdown condiviso da copertina e sezione Countdown.
// Ogni cifra sta in una maschera (.digit) così, nella fase delle
// animazioni, solo la cifra che cambia potrà scorrere dall'alto.

import { raw } from './html.js';
import { countdownParts, pad2 } from './format.js';

const UNITS = ['days', 'hours', 'minutes', 'seconds'];

function valueFor(unit, p) {
  return unit === 'days' ? String(p[unit]) : pad2(p[unit]);
}

export function digits(value) {
  return raw(
    String(value)
      .split('')
      .map((d) => `<span class="digit"><span class="digit__face">${d}</span></span>`)
      .join('')
  );
}

export function initialParts(targetIso) {
  return countdownParts(targetIso);
}

export { UNITS, valueFor };

const subscribers = new Set();
let timer = null;

function tick() {
  subscribers.forEach((fn) => fn());
}

/**
 * Aggiorna ogni [data-cd-unit] dentro root una volta al secondo.
 * onChange(el, oldDigit, newDigit) viene chiamato per ogni cifra cambiata
 * (aggancio per l'animazione della fase 4).
 */
export function startCountdown(root, targetIso, { onDone, onDigitChange, onMinute } = {}) {
  const els = UNITS.map((u) => [u, root.querySelector(`[data-cd-unit="${u}"]`)]).filter(([, el]) => el);
  let lastMinute = -1;

  const update = () => {
    const p = countdownParts(targetIso);
    if (p.done) {
      subscribers.delete(update);
      onDone?.();
      return;
    }
    els.forEach(([unit, el]) => {
      const next = valueFor(unit, p);
      const faces = el.querySelectorAll('.digit__face');
      if (faces.length !== next.length) {
        el.innerHTML = digits(next).value;
        return;
      }
      faces.forEach((face, i) => {
        if (face.textContent !== next[i]) {
          const prev = face.textContent;
          face.textContent = next[i];
          onDigitChange?.(face, prev, next[i]);
        }
      });
    });
    if (p.minutes !== lastMinute) {
      lastMinute = p.minutes;
      onMinute?.(p);
    }
  };

  update();
  subscribers.add(update);
  if (!timer) {
    // Allineato al secondo, così tutte le cifre cambiano insieme.
    const start = () => {
      timer = setInterval(tick, 1000);
      tick();
    };
    setTimeout(start, 1000 - (Date.now() % 1000));
  }
  return () => subscribers.delete(update);
}
