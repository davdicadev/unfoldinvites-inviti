// Piccole utilità per la Web Animations API.
// Si animano solo transform e opacity.

export const EASE = {
  press: 'cubic-bezier(.3,0,.2,1)',
  break: 'cubic-bezier(.4,0,.7,.2)',
  flap: 'cubic-bezier(.65,0,.35,1)',
  outSoft: 'cubic-bezier(.22,1,.36,1)',
  cover: 'cubic-bezier(.16,1,.3,1)',
  stamp: 'cubic-bezier(.34,1.56,.64,1)',
};

export function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** el.animate con fill "both" e gestione dei browser senza WAAPI. */
export function animate(el, keyframes, options) {
  if (!el) return null;
  if (typeof el.animate !== 'function') {
    const last = keyframes[keyframes.length - 1];
    Object.assign(el.style, last);
    return null;
  }
  return el.animate(keyframes, { fill: 'both', ...options });
}

export function finished(anim) {
  return anim?.finished?.catch(() => {}) ?? Promise.resolve();
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Comparsa in sequenza: opacity 0→1 e translateY y→0.
 * Con movimento ridotto: solo opacità, 300 ms.
 */
export function revealSequence(els, { y = 24, duration = 600, stagger = 90, delay = 0, reduced = prefersReducedMotion() } = {}) {
  return Array.from(els).map((el, i) => {
    el.classList.add('is-revealing');
    const a = reduced
      ? animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: delay + i * 40, easing: 'linear' })
      : animate(
          el,
          [
            { opacity: 0, transform: `translateY(${y}px)` },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration, delay: delay + i * stagger, easing: EASE.outSoft }
        );
    const done = () => {
      el.classList.remove('is-revealing');
      el.classList.add('is-revealed');
      a?.cancel();
    };
    if (a) a.onfinish = done;
    else done();
    return a;
  });
}
