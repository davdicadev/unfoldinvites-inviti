// Comparsa delle sezioni allo scorrere (IntersectionObserver, una volta sola).
// Ordine nel DOM = etichetta → titolo → ornamento → testo → bottoni.
// opacity 0→1, translateY 24→0, 600 ms, ritardo 90 ms tra gli elementi.

import { revealSequence } from '../lib/motion.js';

const MAX_STAGGERED = 8; // oltre, gli elementi entrano insieme all'ultimo

export function mountReveal(root, { reduced }) {
  if (!('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-reveal');

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        const items = [...entry.target.querySelectorAll('[data-reveal]')].filter(
          (el) => !el.classList.contains('is-revealed') && !el.classList.contains('is-revealing')
        );
        const head = items.slice(0, MAX_STAGGERED);
        const tail = items.slice(MAX_STAGGERED);
        revealSequence(head, { reduced });
        revealSequence(tail, { reduced, delay: MAX_STAGGERED * 90, stagger: 0 });
      });
    },
    // "Sezione al 20% nello schermo": il bordo superiore supera l'80% dell'altezza
    { rootMargin: '0px 0px -20% 0px', threshold: 0 }
  );

  root.querySelectorAll('.sec:not(.sec--cover)').forEach((sec) => io.observe(sec));
}

/** Cifra del countdown che cambia: scorre dall'alto dentro la sua maschera. */
export function digitRoll(reduced) {
  if (reduced) return undefined;
  return (face) => {
    face.animate?.(
      [{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }],
      { duration: 400, easing: 'cubic-bezier(.3,0,.2,1)' }
    );
  };
}
