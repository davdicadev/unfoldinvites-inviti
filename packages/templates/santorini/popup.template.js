// Save the Date 3D Pop-Up Santorini: stesse sezioni del Save the Date, ma in cima alla pagina
// c'è una cartolina che si apre in rilievo (effects/popup.js) al posto della porta.

import schema from './schema.popup.json' with { type: 'json' };
import demo from './demo.popup.json' with { type: 'json' };
import { santoriniStd } from './std.js';

const texts = {
  it: {
    'popup.eyebrow': 'Save the Date',
    'popup.keep': 'Segnatevi la data',
    'popup.soon': "L'invito ufficiale arriverà presto",
    'popup.replay': 'Rivedi',
    'popup.close': 'Richiudi la cartolina',
    'popup.hintMouse': 'Muovi il mouse sulla cartolina',
    'popup.hintTilt': 'Inclina il telefono',
    'popup.hintClose': 'tocca per richiuderla',
  },
  en: {
    'popup.eyebrow': 'Save the Date',
    'popup.keep': 'Mark your calendar',
    'popup.soon': 'The formal invitation will follow soon',
    'popup.replay': 'Replay',
    'popup.close': 'Close the card',
    'popup.hintMouse': 'Move the mouse over the card',
    'popup.hintTilt': 'Tilt your phone',
    'popup.hintClose': 'tap to close it',
  },
};

/** @type {import('../index.js').TemplateDefinition} */
export const santoriniPopup = {
  ...santoriniStd,
  id: 'santorini-popup',
  version: 1,
  product: 'save_the_date_popup',
  name: 'Santorini · 3D Pop-Up',
  schema,
  demo,
  strings: Object.fromEntries(Object.entries(santoriniStd.strings).map(([l, s]) => [l, { ...s, ...(texts[l] ?? {}) }])),
  stylesheets: [...santoriniStd.stylesheets.filter((s) => s !== 'styles/door.css'), 'styles/popup.css'],
  runtime: 'main-popup.js',
};
