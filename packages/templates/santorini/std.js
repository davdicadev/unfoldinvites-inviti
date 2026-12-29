// Save the Date Santorini: stesso stile, stessi file e stessa porta dell'invito Santorini, con
// uno schema più piccolo (un giorno, poche sezioni, niente RSVP).
// Template provvisorio: quelli definitivi arriveranno dai design di Claude Design.

import schema from './schema.std.json' with { type: 'json' };
import demo from './demo.std.json' with { type: 'json' };
import { santorini } from './index.js';

/** Testi fissi che cambiano rispetto all'invito. */
const overrides = {
  it: {
    skipToContent: 'Vai al contenuto del Save the Date',
    'envelope.open': 'Apri il Save the Date di {names}',
    'farewell.thanks': 'Grazie per aver atteso con noi il grande giorno',
  },
  en: {
    skipToContent: 'Skip to the Save the Date',
    'envelope.open': "Open {names}'s Save the Date",
    'farewell.thanks': 'Thank you for waiting for the big day with us',
  },
};

/** @type {import('../index.js').TemplateDefinition} */
export const santoriniStd = {
  ...santorini,
  id: 'santorini-std',
  version: 1,
  product: 'save_the_date',
  name: 'Santorini · Save the Date',
  /** Cartella dei file: quella di Santorini. */
  dir: 'santorini',
  schema,
  demo,
  strings: Object.fromEntries(Object.entries(santorini.strings).map(([l, s]) => [l, { ...s, ...(overrides[l] ?? {}) }])),
};
