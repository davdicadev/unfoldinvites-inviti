// Template Zagara (Costiera Amalfitana): definizione letta dalla piattaforma.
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
export const zagara = {
  id: 'zagara',
  version: 1,
  product: 'invitation',
  name: 'Zagara',
  schema,
  demo,
  strings: { it, en },
  createContext,
  renderSections,
  sprite: `<div id="unfold-sprite">${SPRITE}</div>`,
  /** Foto della busta chiusa per "Si comincia" (web/scripts/envelope-previews.mjs). */
  envelopePreview: 'assets/preview/busta.webp',
  /** Le icone a scelta di Viaggio e alloggi come appaiono nell'invito, per l'editor. */
  icons: iconPreviews(SPRITE, 1.5),
  themeColor: '#F5EDE0',
  stylesheets: ['styles/tokens.css', 'styles/base.css', 'styles/sections.css', 'styles/opening.css'],
  fonts: ['assets/fonts/cormorant.woff2', 'assets/fonts/cormorant-italic.woff2', 'assets/fonts/jost.woff2'],
  runtime: 'main.js',
  /** Il runtime è un solo modulo ES (main.js) prodotto da esbuild: importa file di Madreperla. */
  publicDirs: ['assets', 'styles'],
  publicFiles: [],
};
