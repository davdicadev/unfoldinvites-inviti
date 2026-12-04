// Ingresso delle sezioni: ognuna sale di 24 px e compare in 600 ms, una volta sola, quando
// il 15% è nello schermo. Le classi le legge il CSS (.js-reveal, .is-in).
// Movimento ridotto: nessun ingresso, tutto è già al suo posto.
export function mountReveal(root, { reduced }) {
  if (reduced || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add('is-in');
    });
  }, { threshold: 0.15 });
  root.querySelectorAll('.sec:not(.sec--cover), .day-marker').forEach((el) => {
    // Le sezioni molto alte partono appena entrano (il 15% potrebbe non bastare).
    if (el.getBoundingClientRect().height > innerHeight * 5) el.classList.add('is-in');
    else io.observe(el);
  });
}
