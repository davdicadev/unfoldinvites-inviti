// Registro delle sezioni. Ogni modulo esporta:
//   meta      { tone: 'light' | 'dark', glow?, fullscreen? }
//   render(sezione, ctx) → markup (funzione pura, nessun accesso al DOM)
//   enhance?(elemento, sezione, ctx) → comportamento nel browser
// Le sezioni sono indipendenti: si possono riordinare o togliere da content.json.

import * as cover from './cover.js';
import * as scratch from './scratch.js';
import * as countdown from './countdown.js';
import * as ceremony from './ceremony.js';
import * as schedule from './schedule.js';
import * as welcome from './welcome.js';
import * as dresscode from './dresscode.js';
import * as story from './story.js';
import * as gallery from './gallery.js';
import * as travel from './travel.js';
import * as gifts from './gifts.js';
import * as faq from './faq.js';
import * as rsvp from './rsvp.js';
import * as free from './free.js';
import * as closing from './closing.js';

export const registry = {
  cover,
  scratch,
  countdown,
  ceremony,
  schedule,
  welcome,
  dresscode,
  story,
  gallery,
  travel,
  gifts,
  faq,
  rsvp,
  free,
  closing,
};
