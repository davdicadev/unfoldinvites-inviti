// Save the Date 3D Pop-Up Madreperla: stesso schema e stesse sezioni del Save the Date,
// ma si apre come un biglietto i cui strati si alzano dalla pagina (effects/popup.js).
// Template provvisorio (fase 8): i Pop-Up definitivi arriveranno dagli storyboard di Claude Design.

import schema from './schema.popup.json' with { type: 'json' };
import demo from './demo.popup.json' with { type: 'json' };
import { madreperlaStd } from './std.js';

const overrides = {
  it: {
    'envelope.open': 'Apri il biglietto toccando il sigillo',
    'popup.open': 'Apri il biglietto',
    'popup.close': 'Chiudi il biglietto',
    'popup.hintClose': 'Tocca il biglietto per chiuderlo',
    'popup.scroll': 'Scorri per i dettagli',
  },
  en: {
    'envelope.open': 'Open the card by tapping the seal',
    'popup.open': 'Open the card',
    'popup.close': 'Close the card',
    'popup.hintClose': 'Tap the card to close it',
    'popup.scroll': 'Scroll for the details',
  },
};

/** @type {import('../index.js').TemplateDefinition} */
export const madreperlaPopup = {
  ...madreperlaStd,
  id: 'madreperla-popup',
  version: 1,
  product: 'save_the_date_popup',
  name: 'Madreperla · 3D Pop-Up',
  schema,
  demo,
  strings: Object.fromEntries(Object.entries(madreperlaStd.strings).map(([l, s]) => [l, { ...s, ...(overrides[l] ?? {}) }])),
  stylesheets: [...madreperlaStd.stylesheets, 'styles/popup.css'],
  runtime: 'main-popup.js',
  publicFiles: [...madreperlaStd.publicFiles, 'main-popup.js'],
};
