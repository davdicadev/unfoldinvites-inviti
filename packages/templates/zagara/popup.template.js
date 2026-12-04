// Save the Date 3D Pop-Up Zagara: stesso schema e stesse sezioni del Save the Date, ma in cima
// alla pagina c'è un biglietto pop-up (effects/popup.js): la busta si solleva e il paese,
// le barche, il cartiglio con i nomi e i rami di limone si alzano davanti alla baia.

import schema from './schema.popup.json' with { type: 'json' };
import demo from './demo.popup.json' with { type: 'json' };
import { zagaraStd } from './std.js';

const overrides = {
  it: { 'envelope.open': 'Apri il biglietto di {names}' },
  en: { 'envelope.open': "Open {names}'s card" },
};

/** @type {import('../index.js').TemplateDefinition} */
export const zagaraPopup = {
  ...zagaraStd,
  id: 'zagara-popup',
  version: 1,
  product: 'save_the_date_popup',
  name: 'Zagara · 3D Pop-Up',
  schema,
  demo,
  strings: Object.fromEntries(Object.entries(zagaraStd.strings).map(([l, s]) => [l, { ...s, ...(overrides[l] ?? {}) }])),
  stylesheets: [...zagaraStd.stylesheets.filter((s) => s !== 'styles/opening.css'), 'styles/popup.css'],
  runtime: 'main-popup.js',
};
