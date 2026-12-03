// Musica: parte solo al tocco sulla busta (mai prima), volume 0 → 0,6 in 2000 ms.
// Bottone sempre in basso a destra (44 px), colori invertiti sulle sezioni Ardesia,
// ricorda la scelta nella sessione (sessionStorage), pausa quando la pagina va in background.
// Il volume passa da Web Audio (GainNode): su iOS audio.volume non è modificabile.

import { html, raw, toString } from '../lib/html.js';
import { icon } from '../lib/ornaments.js';

const KEY = 'unfold:music';
const TARGET = 0.6;

function remembered() {
  try { return sessionStorage.getItem(KEY); } catch { return null; }
}
function remember(v) {
  try { sessionStorage.setItem(KEY, v); } catch { /* navigazione privata */ }
}

/**
 * @param {object} ctx
 * @param {{ buttonInner?: string }} [opts] contenuto del bottone (icone) per i template che lo disegnano diversamente
 */
export function createMusic(ctx, { buttonInner } = {}) {
  const src = ctx.content.music?.src;
  if (!src) return null;

  let audio = null;
  let ac = null;
  let gain = null;
  let playing = false;
  let resumeOnVisible = false;
  let button = null;

  const ensureAudio = () => {
    if (audio) return;
    audio = new Audio();
    audio.src = src; // caricata solo ora: dopo il tocco sulla busta
    audio.loop = true;
    audio.preload = 'auto';
    audio.setAttribute('playsinline', '');
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      try {
        ac = new AC();
        gain = ac.createGain();
        gain.gain.value = 0;
        ac.createMediaElementSource(audio).connect(gain).connect(ac.destination);
      } catch {
        ac = null;
        gain = null;
      }
    }
    if (!gain) audio.volume = 0;
  };

  const fadeTo = (value, ms, delayMs = 0) => {
    if (gain && ac) {
      const t = ac.currentTime + delayMs / 1000;
      gain.gain.cancelScheduledValues(ac.currentTime);
      gain.gain.setValueAtTime(gain.gain.value, ac.currentTime);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(value, t + ms / 1000);
    } else if (audio) {
      const start = performance.now() + delayMs;
      const from = audio.volume;
      const step = (now) => {
        const k = Math.min(1, Math.max(0, (now - start) / ms));
        try { audio.volume = from + (value - from) * k; } catch { /* iOS */ }
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  };

  const render = () => {
    if (!button) return;
    button.dataset.playing = String(playing);
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', ctx.t(playing ? 'music.pause' : 'music.play'));
  };

  /** Da chiamare dentro il gesto dell'utente (tocco). */
  const play = ({ delay = 0, fade = 2000 } = {}) => {
    ensureAudio();
    ac?.resume?.();
    const p = audio.play();
    playing = true;
    render();
    fadeTo(TARGET, fade, delay);
    p?.catch?.(() => { playing = false; render(); });
  };

  const pause = (fade = 300) => {
    if (!audio || !playing) return;
    playing = false;
    render();
    fadeTo(0, fade);
    setTimeout(() => { if (!playing) audio.pause(); }, fade + 20);
  };

  const mountButton = (host) => {
    host.insertAdjacentHTML('beforeend', toString(html`<button type="button" class="music" data-playing="false" aria-pressed="false" aria-label="${ctx.t('music.play')}">
      ${buttonInner ? raw(buttonInner) : html`<span class="music__bars" aria-hidden="true"><span></span><span></span><span></span></span>
      ${icon('speaker-off', 18, { cls: 'music__off' })}`}
    </button>`));
    button = host.querySelector('.music');
    button.addEventListener('click', () => {
      if (playing) { pause(); remember('off'); }
      else { play({ fade: 600 }); remember('on'); }
    });
    trackTone(button);
    render();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resumeOnVisible = playing;
      if (playing) { playing = false; audio?.pause(); render(); }
    } else if (resumeOnVisible) {
      resumeOnVisible = false;
      ac?.resume?.();
      audio?.play().then(() => { playing = true; render(); }).catch(() => {});
    }
  });

  return {
    /** Al tocco sulla busta: parte a 500 ms con dissolvenza di 2 s, salvo scelta contraria. */
    onEnvelopeTap() {
      if (remembered() === 'off') return;
      play({ delay: 500, fade: 2000 });
    },
    mountButton,
    get playing() { return playing; },
  };
}

/**
 * Il bottone inverte i colori quando passa sopra una zona Ardesia.
 * Le posizioni delle zone scure si calcolano una volta (e quando cambia il
 * layout): durante lo scorrimento si confrontano solo numeri, senza hit-test.
 */
function trackTone(btn) {
  let zones = [];
  let raf = 0;
  const measure = () => {
    zones = [...document.querySelectorAll('.tone-dark')].map((el) => {
      const r = el.getBoundingClientRect();
      return [r.top + scrollY, r.bottom + scrollY];
    });
  };
  const update = () => {
    raf = 0;
    const r = btn.getBoundingClientRect();
    const y = r.top + r.height / 2 + scrollY;
    btn.classList.toggle('music--on-dark', zones.some(([a, b]) => y >= a && y <= b));
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', schedule, { passive: true });
  const main = document.getElementById('invito');
  if (main && 'ResizeObserver' in window) {
    new ResizeObserver(() => { measure(); schedule(); }).observe(main);
  } else {
    addEventListener('resize', () => { measure(); schedule(); });
  }
  measure();
  schedule();
}
