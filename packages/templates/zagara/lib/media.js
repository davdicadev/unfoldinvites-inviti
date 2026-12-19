// Indirizzi dei file del template nel browser e video della baia.
// La cartella del template si ricava dal foglio di stile già caricato: vale sia per il
// modulo (bundle esm) sia per la versione offline, senza dipendere da import.meta.url.

let cached = null;

/** URL assoluto di un file del template, es. asset('assets/video/apertura.mp4'). */
export function asset(path) {
  if (!cached) {
    const link = document.querySelector('link[rel="stylesheet"][href*="styles/tokens.css"]');
    cached = link ? new URL('../', link.href).href : new URL('./', location.href).href;
  }
  return cached + path;
}

/** Il browser sa riprodurre almeno uno dei due formati? */
export function canPlayVideo() {
  const v = document.createElement('video');
  return Boolean(v.canPlayType?.('video/webm; codecs="vp9"') || v.canPlayType?.('video/mp4; codecs="avc1.42E01E"') || v.canPlayType?.('video/mp4'));
}

/** Crea un <video> muto, in linea, con le due sorgenti (webm prima, poi mp4). */
export function makeVideo(name, { loop = false, poster = null, cls = '' } = {}) {
  const v = document.createElement('video');
  v.className = cls;
  v.muted = true;
  v.defaultMuted = true;
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.setAttribute('muted', '');
  v.setAttribute('aria-hidden', 'true');
  v.setAttribute('tabindex', '-1');
  v.disablePictureInPicture = true;
  v.preload = 'auto';
  v.loop = loop;
  if (poster) v.poster = asset(poster);
  for (const [ext, type] of [['webm', 'video/webm'], ['mp4', 'video/mp4']]) {
    const s = document.createElement('source');
    s.src = asset(`assets/video/${name}.${ext}`);
    s.type = type;
    v.append(s);
  }
  return v;
}

/**
 * Baia dipinta nella cornice ad arco della copertina: il quadro (poster) è già lo sfondo CSS;
 * qui, se il movimento non è ridotto, si aggiunge il video in loop (barche e acqua che si muovono)
 * e lo si mette in pausa quando esce dallo schermo.
 */
export function mountBay(el, ctx) {
  if (ctx.reducedMotion || !canPlayVideo()) return;
  const start = () => {
    const v = makeVideo('baia-loop', { loop: true, cls: 'arch__video' });
    v.addEventListener('playing', () => el.classList.add('is-playing'), { once: true });
    el.append(v);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      }).observe(el);
    } else {
      v.play().catch(() => {});
    }
  };
  // Il video della copertina parte dopo l'apertura (o subito se la pagina è già aperta).
  if (document.documentElement.classList.contains('is-sealed')) {
    document.addEventListener('unfold:opened', start, { once: true });
  } else {
    start();
  }
}
