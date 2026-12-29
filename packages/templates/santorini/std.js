// Save the Date Santorini: stesso stile, stessi file e stessa porta dell'invito Santorini, con
// uno schema più piccolo (un giorno, poche sezioni, niente RSVP).
// Copertina e calendario seguono il prototipo approvato (sections/std.js).

import schema from './schema.std.json' with { type: 'json' };
import demo from './demo.std.json' with { type: 'json' };
import { santorini } from './index.js';

/** Testi fissi che cambiano rispetto all'invito. */
const overrides = {
  it: {
    'std.soon': "L'invito ufficiale arriverà presto",
    'std.replay': "Rivedi l'apertura",
    'std.calendar': 'Aggiungi al calendario',
    'std.calendarNote': 'Google, Apple o Outlook: scegli tu.',
    skipToContent: 'Vai al contenuto del Save the Date',
    'envelope.open': 'Apri il Save the Date di {names}',
    'farewell.thanks': 'Grazie per aver atteso con noi il grande giorno',
  },
  en: {
    'std.soon': 'The formal invitation will follow soon',
    'std.replay': 'Replay the opening',
    'std.calendar': 'Add to calendar',
    'std.calendarNote': 'Google, Apple or Outlook: your choice.',
    skipToContent: 'Skip to the Save the Date',
    'envelope.open': "Open {names}'s Save the Date",
    'farewell.thanks': 'Thank you for waiting for the big day with us',
  },
};

/** @type {import('../index.js').TemplateDefinition} */
export const santoriniStd = {
  ...santorini,
  id: 'santorini-std',
  version: 2,
  product: 'save_the_date',
  name: 'Santorini · Save the Date',
  /** Cartella dei file: quella di Santorini. */
  dir: 'santorini',
  schema,
  demo,
  strings: Object.fromEntries(Object.entries(santorini.strings).map(([l, s]) => [l, { ...s, ...(overrides[l] ?? {}) }])),
};
