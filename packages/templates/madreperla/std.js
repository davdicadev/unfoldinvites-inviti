// Save the Date Madreperla: stesso stile, stessi file e stesse animazioni dell'invito
// Madreperla, con uno schema più piccolo (un giorno, poche sezioni, niente RSVP).
// Template provvisorio: i Save the Date definitivi arriveranno dai design di Claude Design.

import schema from './schema.std.json' with { type: 'json' };
import demo from './demo.std.json' with { type: 'json' };
import { madreperla } from './index.js';

/** Testi fissi che cambiano rispetto all'invito. */
const overrides = {
  it: {
    skipToContent: 'Vai al contenuto del Save the Date',
    'envelope.open': 'Apri il Save the Date toccando il sigillo',
    'farewell.thanks': 'Grazie per aver atteso con noi il grande giorno',
  },
  en: {
    skipToContent: 'Skip to the Save the Date',
    'envelope.open': 'Open the Save the Date by tapping the seal',
    'farewell.thanks': 'Thank you for waiting for the big day with us',
  },
};

/** @type {import('../index.js').TemplateDefinition} */
export const madreperlaStd = {
  ...madreperla,
  id: 'madreperla-std',
  version: 1,
  product: 'save_the_date',
  name: 'Madreperla · Save the Date',
  /** Cartella dei file: quella di Madreperla. */
  dir: 'madreperla',
  schema,
  demo,
  strings: Object.fromEntries(Object.entries(madreperla.strings).map(([l, s]) => [l, { ...s, ...(overrides[l] ?? {}) }])),
};
