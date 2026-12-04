// Save the Date Zagara: stesso stile, stessi file e stessa busta dell'invito Zagara, con uno
// schema più piccolo (un giorno, poche sezioni, niente RSVP) e sezioni proprie (sections/std.js).

import schema from './schema.std.json' with { type: 'json' };
import demo from './demo.std.json' with { type: 'json' };
import { zagara } from './index.js';
import { renderSectionsStd } from './render.js';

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
export const zagaraStd = {
  ...zagara,
  id: 'zagara-std',
  version: 1,
  product: 'save_the_date',
  name: 'Zagara · Save the Date',
  /** Cartella dei file: quella di Zagara. */
  dir: 'zagara',
  schema,
  demo,
  strings: Object.fromEntries(Object.entries(zagara.strings).map(([l, s]) => [l, { ...s, ...(overrides[l] ?? {}) }])),
  renderSections: renderSectionsStd,
  runtime: 'main-std.js',
};
