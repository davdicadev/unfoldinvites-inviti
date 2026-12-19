// Comportamenti di Zagara nel browser (invito, Save the Date e Pop-Up). L'HTML arriva già
// composto dal server: qui si leggono i dati incorporati e si accendono apertura, ingresso
// delle sezioni, baia in movimento, galleria, gratta e scopri, RSVP, petali e musica.
// Niente richieste di rete per i contenuti.
import { createContext } from '../../madreperla/lib/context.js';
import { createMusic } from '../../madreperla/effects/music.js';
import { html, toString } from '../../madreperla/lib/html.js';
import { icon, injectSprite } from './ornaments.js';
import { petals } from './petals.js';
import { mountReveal } from '../effects/reveal.js';
import { mountScratch } from '../effects/scratch.js';
import { fitNames, mountFit } from '../../madreperla/lib/fit.js';

function readData() {
  return JSON.parse(document.getElementById('unfold-data').textContent);
}

/**
 * @param {{ renderSections: Function, mountOpening: (host: HTMLElement, ctx: object, hooks: object) => unknown }} opts
 */
export function boot(opts) {
  try {
    start(opts);
  } catch (err) {
    console.error(err);
  }
}

function start({ renderSections, mountOpening, sealed = true }) {
  const { content, strings, options } = readData();
  const ctx = createContext(content, strings);
  ctx.effects = { scratch: mountScratch };
  const root = document.documentElement;

  injectSprite();
  // Prima delle sezioni: la baia della copertina aspetta la fine dell'apertura per partire.
  if (!options.open && sealed) root.classList.add('is-sealed');

  const app = document.getElementById('invito');
  const sections = renderSections(ctx, { sectionTiers: options.sectionTiers });
  sections.forEach(({ id, section, mod }) => {
    if (!mod?.enhance) return;
    const el = document.getElementById(id);
    if (!el) return;
    try {
      mod.enhance(el, section, ctx);
    } catch (err) {
      console.error(`[sezione ${section.type}]`, err);
    }
  });
  mountReveal(app, { reduced: ctx.reducedMotion });
  mountClosingPetals(app, ctx);

  const music = createMusic(ctx, {
    buttonInner: toString(html`${icon('speaker-on', 22, { strokeWidth: 1.6, cls: 'music__on' })}${icon('speaker-off', 22, { strokeWidth: 1.6, cls: 'music__off' })}`),
  });
  music?.mountButton(document.body);

  if (!options.open) {
    mountOpening(document.body, ctx, { onOpen: () => music?.onEnvelopeTap() });
  } else {
    root.classList.remove('is-sealed');
  }

  // "Rivedi l'apertura" (chiusura del Save the Date): solo dove c'è un'apertura da rivedere.
  document.querySelectorAll('[data-replay]').forEach((b) => {
    if (options.open) return;
    b.hidden = false;
    b.addEventListener('click', () => {
      if (document.querySelector('.pop')) { document.dispatchEvent(new CustomEvent('unfold:replay')); return; }
      mountOpening(document.body, ctx, { onOpen: () => {} });
      fitNames(document);
    });
  });
  // Nomi lunghi: il corpo si riduce finché ogni parola entra nella riga (anche sulla busta e nel Pop-Up).
  mountFit(document);
  root.classList.add('is-ready');
}

/** Quando il finale entra nello schermo cadono i petali (una volta). */
function mountClosingPetals(app, ctx) {
  const end = app.querySelector('.sec--closing');
  if (!end || ctx.reducedMotion || !('IntersectionObserver' in window)) return;
  const host = document.createElement('div');
  host.className = 'petals';
  host.setAttribute('aria-hidden', 'true');
  end.append(host);
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    petals(host, 12);
  }, { threshold: 0.6 });
  io.observe(end);
}
