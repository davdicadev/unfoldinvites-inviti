// Template Madreperla: definizione letta dalla piattaforma.
// Contenuti → schema.json · composizione → render.js · comportamenti → main.js.

import schema from './schema.json' with { type: 'json' };
import demo from './demo.json' with { type: 'json' };
import it from './i18n/it.json' with { type: 'json' };
import en from './i18n/en.json' with { type: 'json' };
import { createContext } from './lib/context.js';
import { SPRITE } from './lib/ornaments.js';
import { iconPreviews } from '../core/icons.js';
import { renderSections } from './render.js';

/** @type {import('../index.js').TemplateDefinition} */
export const madreperla = {
  id: 'madreperla',
  version: 2,
  product: 'invitation',
  name: 'Madreperla',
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
  themeColor: '#EEE6DA',
  stylesheets: ['styles/tokens.css', 'styles/base.css', 'styles/sections.css', 'styles/effects.css'],
  fonts: ['assets/fonts/pinyon.woff2', 'assets/fonts/cormorant.woff2', 'assets/fonts/jost.woff2'],
  runtime: 'main.js',
  /** File da servire nel browser (copiati in apps/web/public/t/<id>/v<version>/). */
  publicDirs: ['assets', 'effects', 'i18n', 'lib', 'sections', 'styles'],
  publicFiles: ['main.js', 'render.js'],
};
