// Ingresso delle sezioni: ognuna sale di 16 px e compare in 500 ms, una volta sola,
// quando un quarto è nello schermo. Le classi le legge il CSS (.js-reveal, .is-in).
export function mountReveal(root, { reduced }) {
  if (reduced || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add('is-in');
    });
  }, { threshold: 0.25 });
  root.querySelectorAll('.sec:not(.sec--cover), .day-marker').forEach((el) => {
    // Le sezioni più alte dello schermo partono appena entrano (un quarto potrebbe non bastare).
    if (el.getBoundingClientRect().height > innerHeight * 3) el.classList.add('is-in');
    else io.observe(el);
  });
}
