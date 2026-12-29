// Registro dei template (senza i validatori generati, che lo importano).
import { madreperla } from './madreperla/index.js';
import { madreperlaStd } from './madreperla/std.js';
import { madreperlaPopup } from './madreperla/popup.template.js';
import { santorini } from './santorini/index.js';
import { santoriniStd } from './santorini/std.js';
import { santoriniPopup } from './santorini/popup.template.js';
import { zagara } from './zagara/index.js';
import { zagaraStd } from './zagara/std.js';
import { zagaraPopup } from './zagara/popup.template.js';

/** Tutti i template, per id. Aggiungere un template = aggiungerlo qui, poi npm run validators -w packages/templates. */
export const templates = { [madreperla.id]: madreperla, [madreperlaStd.id]: madreperlaStd, [madreperlaPopup.id]: madreperlaPopup, [santorini.id]: santorini, [santoriniStd.id]: santoriniStd, [santoriniPopup.id]: santoriniPopup, [zagara.id]: zagara, [zagaraStd.id]: zagaraStd, [zagaraPopup.id]: zagaraPopup };

export function getTemplate(id) {
  return Object.hasOwn(templates, id) ? templates[id] : null;
}
