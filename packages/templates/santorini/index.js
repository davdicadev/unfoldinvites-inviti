// Template Santorini: definizione letta dalla piattaforma.
// Contenuti → schema.json · composizione → render.js · comportamenti → main.js.
// Riusa la logica di Madreperla (contesto, formati, RSVP, galleria, musica): per questo il
// codice per il browser viene raccolto in un solo modulo (bundle) al momento della copia.

import schema from './schema.json' with { type: 'json' };
import demo from './demo.json' with { type: 'json' };
import it from './i18n/it.json' with { type: 'json' };
import en from './i18n/en.json' with { type: 'json' };
import { createContext } from '../madreperla/lib/context.js';
import { SPRITE } from './lib/ornaments.js';
import { iconPreviews } from '../core/icons.js';
import { renderSections } from './render.js';

/** @type {import('../index.js').TemplateDefinition} */
export const santorini = {
  id: 'santorini',
  version: 1,
  product: 'invitation',
  name: 'Santorini',
  schema,
  demo,
  strings: { it, en },
  createContext,
  renderSections,
  sprite: `<div id="unfold-sprite">${SPRITE}</div>`,
  /** Foto della busta chiusa per "Si comincia" (web/scripts/envelope-previews.mjs). */
  envelopePreview: 'assets/preview/busta.webp',
  /** Le icone a scelta di Viaggio e alloggi come appaiono nell'invito, per l'editor. */
  icons: iconPreviews(SPRITE, 1.7),
  themeColor: '#FBFAF7',
  stylesheets: ['styles/tokens.css', 'styles/base.css', 'styles/sections.css', 'styles/door.css'],
  fonts: ['assets/fonts/fondamento.woff2', 'assets/fonts/barlow-500.woff2', 'assets/fonts/barlow-600.woff2'],
  runtime: 'main.js',
  /** Il runtime è un solo modulo ES (main.js) prodotto da esbuild: importa file di Madreperla. */
  publicDirs: ['assets', 'styles'],
  publicFiles: [],
};
