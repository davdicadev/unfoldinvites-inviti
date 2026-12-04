// Comportamenti dell'invito nel browser (comuni a tutti i Save the Date e inviti Madreperla).
// L'HTML arriva già composto dal server: qui si leggono i dati incorporati
// nella pagina e si "accendono" busta, animazioni, galleria, gratta e scopri,
// conferma RSVP e musica. Niente richieste di rete per i contenuti.

import { createContext } from './context.js';
import { injectSprite } from './ornaments.js';
import { mountArches } from './arch.js';
import { mountFit } from './fit.js';
import { renderSections } from '../render.js';
import { mountReveal, digitRoll } from '../effects/reveal.js';
import { mountScratch } from '../effects/scratch.js';
import { rsvpConfirm } from '../effects/rsvp-confirm.js';
import { createMusic } from '../effects/music.js';

function readData() {
  const el = document.getElementById('unfold-data');
  return JSON.parse(el.textContent);
}

/**
 * Avvio dell'invito: sezioni, animazioni, musica e apertura (busta o biglietto pop-up).
 * @param {{ mountOpening: (host: HTMLElement, ctx: object, hooks: object) => unknown }} opts
 */
export function boot({ mountOpening }) {
  try {
    start(mountOpening);
  } catch (err) {
    console.error(err);
  }
}

function start(mountOpening) {
  const { content, strings, options } = readData();
  const ctx = createContext(content, strings);
  ctx.effects = {
    scratch: mountScratch,
    rsvpConfirm: rsvpConfirm(ctx.reducedMotion),
  };
  ctx.onDigitChange = digitRoll(ctx.reducedMotion);

  injectSprite();
  const app = document.getElementById('app');
  // Stessa composizione del server: serve solo a ritrovare ogni sezione e i suoi dati.
  const sections = renderSections(ctx, { sectionTiers: options.sectionTiers });

  sections.forEach(({ id, section, mod }) => {
    if (!mod?.enhance) return;
    const el = document.getElementById(id);
    if (!el) return;
    try {
      mod.enhance(el, section, ctx);
    } catch (err) {
      // Una sezione che si rompe non deve rompere la pagina.
      console.error(`[sezione ${section.type}]`, err);
    }
  });
  mountArches(app);
  mountReveal(app, { reduced: ctx.reducedMotion });

  const music = createMusic(ctx);
  music?.mountButton(document.body);

  if (!options.open) {
    // onOpen è chiamato dentro il tocco: i browser permettono l'audio solo lì
    mountOpening(document.body, ctx, { onOpen: () => music?.onEnvelopeTap() });
  }
  mountFit(document);
  document.documentElement.classList.add('is-ready');
}
