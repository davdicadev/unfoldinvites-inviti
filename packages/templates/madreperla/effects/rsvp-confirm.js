// Conferma RSVP (3 fotogrammi, 1400 ms):
//   0–300     il modulo si dissolve (opacity → 0, Y −16 px), ease-out
//   300–900   il sigillo col cuore si "stampa": scale 1.4 → .95 → 1, opacity 0 → 1
//   900–1400  testo e riepilogo compaiono (600 ms); 6 petali cadono in 1800 ms
// Movimento ridotto: sigillo e testo in dissolvenza, niente petali.
// (Il caricamento sul bottone avviene prima, durante l'invio.)

import { animate, finished, EASE, revealSequence } from '../lib/motion.js';

// Posizioni dei petali dalla tavola "RSVP — conferma" (390 × 844)
const PETALS = [
  [70, 110, -20], [310, 150, 30], [44, 330, 50], [328, 380, -40], [96, 560, 15], [290, 600, -25],
];

export function rsvpConfirm(reduced) {
  return async (root, { form, done }, show) => {
    const head = root.querySelector('.sec-head');
    const out = reduced
      ? animate(form, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out' })
      : animate(form, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-16px)' }], { duration: 300, easing: 'ease-out' });
    animate(head, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out' });
    await finished(out);

    const seal = done.querySelector('.rsvp__seal');
    const lines = done.querySelectorAll('.rsvp__sent, .rsvp__thanks, .rsvp__thanks-text, .rsvp__recap, .rsvp__edit');
    lines.forEach((l) => { l.style.opacity = '0'; });
    seal.style.opacity = '0';
    show();
    out?.cancel();
    head.getAnimations?.().forEach((a) => a.cancel());

    if (reduced) {
      await finished(animate(seal, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }));
    } else {
      await finished(animate(seal, [
        { opacity: 0, transform: 'scale(1.4)' },
        { opacity: 1, transform: 'scale(.95)', offset: 0.7 },
        { opacity: 1, transform: 'scale(1)' },
      ], { duration: 600, easing: EASE.stamp }));
      dropPetals(done);
    }
    seal.style.removeProperty('opacity');
    lines.forEach((l) => l.style.removeProperty('opacity'));
    revealSequence(lines, { y: 12, duration: 600, stagger: 60, reduced });
  };
}

function dropPetals(host) {
  let layer = host.querySelector('.rsvp__petals');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'rsvp__petals';
    layer.setAttribute('aria-hidden', 'true');
    host.prepend(layer);
  }
  layer.innerHTML = '';
  PETALS.forEach(([x, y, rot], i) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    p.setAttribute('width', '28');
    p.setAttribute('height', '16');
    p.setAttribute('class', 'rsvp__petal');
    p.style.left = `${(x / 390) * 100}%`;
    p.style.top = `${(y / 844) * 100}%`;
    p.innerHTML = '<use href="#o-petal" fill="#F1E4E2" stroke="#D9C2BC" stroke-width="0.8"/>';
    layer.append(p);
    const dir = i % 2 ? 1 : -1;
    const a = animate(p, [
      { opacity: 0, transform: `translateY(-10px) rotate(${rot}deg)` },
      { opacity: 1, transform: `translateY(6px) rotate(${rot + dir * 8}deg)`, offset: 0.15 },
      { opacity: 0, transform: `translateY(60px) rotate(${rot + dir * 40}deg)` },
    ], { duration: 1800, delay: i * 60, easing: 'cubic-bezier(.3,.1,.4,1)' });
    if (a) a.onfinish = () => p.remove();
  });
}
