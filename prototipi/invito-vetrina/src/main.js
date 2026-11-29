// Avvio dell'invito: carica contenuti e traduzioni, compone le sezioni,
// monta la busta e i comportamenti.

import { createContext } from './lib/context.js';
import { injectSprite } from './lib/ornaments.js';
import { mountArches } from './lib/arch.js';
import { mountFit } from './lib/fit.js';
import { renderSections } from './render.js';
import { mountEnvelope } from './effects/envelope.js';
import { mountReveal, digitRoll } from './effects/reveal.js';
import { mountScratch } from './effects/scratch.js';
import { rsvpConfirm } from './effects/rsvp-confirm.js';
import { createMusic } from './effects/music.js';

const here = (p) => new URL(p, import.meta.url);

async function load() {
  const params = new URLSearchParams(location.search);
  // ?content=… permette di provare contenuti diversi (test dei casi estremi)
  const contentUrl = params.get('content') ? new URL(params.get('content'), location.href) : here('./content.json');
  const [content, strings] = await Promise.all([
    fetch(contentUrl).then((r) => r.json()),
    fetch(here('./i18n/it.json')).then((r) => r.json()),
  ]);
  return { content, strings, params };
}

async function start() {
  const { content, strings, params } = await load();
  const ctx = createContext(content, strings);
  ctx.effects = {
    scratch: mountScratch,
    rsvpConfirm: rsvpConfirm(ctx.reducedMotion),
  };
  ctx.onDigitChange = digitRoll(ctx.reducedMotion);

  document.documentElement.lang = content.meta?.lang || 'it';
  document.documentElement.dir = content.meta?.dir || 'ltr';
  if (content.meta?.title) document.title = content.meta.title;

  injectSprite();
  const app = document.getElementById('app');
  const sections = renderSections(ctx);
  app.innerHTML = `<a class="skip-link" href="#invito">${ctx.t('skipToContent')}</a><main id="invito" class="invite">${sections.map((s) => s.markup).join('')}</main>`;

  sections.forEach(({ id, section, mod }) => {
    const el = document.getElementById(id);
    try {
      mod.enhance?.(el, section, ctx);
    } catch (err) {
      // Una sezione che si rompe non deve rompere la pagina.
      console.error(`[sezione ${section.type}]`, err);
    }
  });
  mountArches(app);
  mountReveal(app, { reduced: ctx.reducedMotion });

  const music = createMusic(ctx);
  music?.mountButton(document.body);

  // ?open=1 salta la busta (utile per test e anteprima del wizard)
  if (params.get('open') !== '1') {
    // onOpen è chiamato dentro il tocco: i browser permettono l'audio solo lì
    mountEnvelope(document.body, ctx, { onOpen: () => music?.onEnvelopeTap() });
  }
  mountFit(document);
  document.documentElement.classList.add('is-ready');
}

start().catch((err) => {
  console.error(err);
  document.getElementById('app').innerHTML = '<p style="padding:24px;font-family:serif">Non è stato possibile caricare l’invito. Riprova tra poco.</p>';
});
