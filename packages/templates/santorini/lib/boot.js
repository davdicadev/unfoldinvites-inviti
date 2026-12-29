// Comportamenti dell'invito Santorini nel browser. L'HTML arriva già composto dal server:
// qui si leggono i dati incorporati e si accendono porta, ingresso delle sezioni,
// galleria, gratta e scopri, RSVP e musica. Niente richieste di rete per i contenuti.
import { createContext } from '../../madreperla/lib/context.js';
import { mountFit } from '../../madreperla/lib/fit.js';
import { createMusic } from '../../madreperla/effects/music.js';
import { html, toString } from '../../madreperla/lib/html.js';
import { icon, injectSprite } from './ornaments.js';
import { renderSections } from '../render.js';
import { mountReveal } from '../effects/reveal.js';
import { mountScratch } from '../effects/scratch.js';
import { mountDoor } from '../effects/door.js';

function readData() {
  return JSON.parse(document.getElementById('unfold-data').textContent);
}

/** @param {{ mountOpening?: (host: HTMLElement, ctx: object, hooks: object) => unknown }} [opts] la porta, se non si dice altro */
export function boot({ mountOpening = mountDoor } = {}) {
  try {
    start(mountOpening);
  } catch (err) {
    console.error(err);
  }
}

function start(mountOpening) {
  const { content, strings, options } = readData();
  const ctx = createContext(content, strings);
  ctx.effects = { scratch: mountScratch };

  injectSprite();
  const app = document.getElementById('app');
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

  const music = createMusic(ctx, {
    buttonInner: toString(html`${icon('speaker-on', 22, { strokeWidth: 1.6, cls: 'music__on' })}${icon('speaker-off', 22, { strokeWidth: 1.6, cls: 'music__off' })}`),
  });
  music?.mountButton(document.body);

  if (!options.open) mountOpening(document.body, ctx, { onOpen: () => music?.onEnvelopeTap() });
  // Save the Date: "Rivedi l'apertura" richiude la porta e torna in cima; la musica resta com'è.
  app.querySelector('[data-replay]')?.addEventListener('click', () => {
    if (document.querySelector('.door')) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    mountOpening(document.body, ctx, {}).querySelector('.door__open')?.focus({ preventScroll: true });
  });
  mountFit(document);
  document.documentElement.classList.add('is-ready');
}
