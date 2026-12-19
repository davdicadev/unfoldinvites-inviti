// Nomi lunghi in Zagara (invito, Save the Date, Pop-Up e pagina ricordo), come per Madreperla e Santorini.
// Lo schema ammette fino a 18 caratteri per nome: oltre 10 il Bodoni corsivo parte da un corpo
// più piccolo (zagara/lib/names.js) e nel browser madreperla/lib/fit.js rifinisce la misura parola per parola.
import { describe, expect, it } from 'vitest';
import { createValidator, renderClosingDocument, renderDocument, resolveLanguage, zagara, zagaraPopup, zagaraStd } from '../index.js';
import { LONG_NAME, longNames } from '../zagara/lib/names.js';
import { FIT_SELECTOR } from '../madreperla/lib/fit.js';
import { renderEnvelope } from '../zagara/effects/envelope.js';
import { renderPopup } from '../zagara/effects/popup.js';

const SHORT = { partner1: 'Giulia', partner2: 'Matteo' };
const LONG = { partner1: 'Mariantonietta', partner2: 'Gianfrancesco' };
const MAX = { partner1: 'Anna Maria Letizia', partner2: 'Massimiliano Ugo' };
const TEMPLATES = [['invito', zagara], ['Save the Date', zagaraStd], ['Pop-Up', zagaraPopup]];

function withNames(t, names) {
  const c = structuredClone(t.demo);
  Object.assign(c.couple, names);
  delete c.couple.monogram;
  return c;
}
const doc = (t, names) => renderDocument({ template: t, content: withNames(t, names), lang: 'it', assetBase: '/t/zagara/' });
const ctxFor = (t, names) => t.createContext(resolveLanguage(withNames(t, names), 'it'), t.strings.it);
/** La pagina come la vede l'ospite: l'HTML del server più la busta o il Pop-Up che lo script aggiunge. */
const page = (t, names) => doc(t, names) + (t === zagaraPopup ? renderPopup(ctxFor(t, names)) : renderEnvelope(ctxFor(t, names)));

/** Classi degli elementi il cui testo è esattamente il nome. */
function nameElements(htmlText, name) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`<(\\w+)\\b[^>]*class="([^"]*)"[^>]*>\\s*${esc}\\s*</\\1>`, 'g');
  return [...htmlText.matchAll(re)].map((m) => m[2]);
}
const fitClasses = FIT_SELECTOR.split(',').map((s) => s.trim().slice(1));

describe('Zagara: nomi lunghi', () => {
  it('la soglia è 10 caratteri, come Santorini', () => {
    expect(LONG_NAME).toBe(10);
    expect(longNames(SHORT)).toBe(false);
    expect(longNames({ partner1: 'Margherita', partner2: 'Ada' })).toBe(false); // 10: ancora normale
    expect(longNames({ partner1: 'Ada', partner2: 'Massimiliano' })).toBe(true);
    expect(longNames({ partner1: '  Ugo  ', partner2: '' })).toBe(false);
    expect(longNames({})).toBe(false);
  });

  it.each(TEMPLATES)('%s: nomi da 18 caratteri sono validi, da 19 no', (_, t) => {
    const v = createValidator(t.schema);
    expect(v(withNames(t, MAX)).errors).toEqual([]);
    expect(v(withNames(t, { partner1: 'A'.repeat(19), partner2: 'Leo' })).errors.length).toBeGreaterThan(0);
  });

  it.each(TEMPLATES)('%s: nomi brevi, corpo normale', (_, t) => {
    expect(page(t, SHORT)).not.toMatch(/names--long|env--long|pop--long|__names--long/);
  });

  it('invito: copertina, busta e finale partono da un corpo più piccolo', () => {
    const html = page(zagara, LONG);
    expect(html).toMatch(/<h1 class="names names--long/);
    expect(html).toContain('class="env env--long"');
    expect(html).toContain('class="closing__names closing__names--long"');
  });

  it('Save the Date: copertina, busta e chiusura partono da un corpo più piccolo', () => {
    const html = page(zagaraStd, LONG);
    expect(html).toMatch(/<h1 class="names names--long/);
    expect(html).toContain('class="env env--long"');
    expect(html).toContain('class="stdclose__names stdclose__names--long"');
  });

  it('Pop-Up: busta, cartiglio e chiusura partono da un corpo più piccolo', () => {
    expect(renderPopup(ctxFor(zagaraPopup, LONG))).toContain('class="pop pop--long"');
    expect(doc(zagaraPopup, LONG)).toContain('stdclose__names--long');
  });

  it.each(TEMPLATES)('%s: ogni nome in pagina ha una classe che lib/fit.js sa adattare', (_, t) => {
    for (const names of [LONG, MAX]) {
      const html = page(t, names);
      for (const n of [names.partner1, names.partner2]) {
        const cls = nameElements(html, n);
        expect(cls.length, n).toBeGreaterThanOrEqual(3); // copertina, busta o Pop-Up, chiusura
        cls.forEach((c) => expect(c.split(' ').some((x) => fitClasses.includes(x)), `"${n}" in class="${c}"`).toBe(true));
      }
    }
  });

  it('busta: i nomi stanno sia sul davanti sia sul foglio che esce', () => {
    const html = renderEnvelope(ctxFor(zagara, MAX));
    for (const n of [MAX.partner1, MAX.partner2]) expect(nameElements(html, n)).toHaveLength(2);
  });

  it('Pop-Up: i nomi stanno sulla busta e sul cartiglio', () => {
    const html = renderPopup(ctxFor(zagaraPopup, MAX));
    for (const n of [MAX.partner1, MAX.partner2]) expect(nameElements(html, n)).toHaveLength(2);
  });

  it.each(TEMPLATES)('%s: la pagina ricordo, senza script, riduce i nomi lunghi', (_, t) => {
    const html = renderClosingDocument({ template: t, content: withNames(t, LONG), lang: 'it', assetBase: '/t/zagara/' });
    expect(html).toContain('farewell__names farewell__names--long');
    const short = renderClosingDocument({ template: t, content: withNames(t, SHORT), lang: 'it', assetBase: '/t/zagara/' });
    expect(short).not.toContain('farewell__names--long');
  });

  it('i nomi lunghi restano testo: niente codice iniettato', () => {
    const html = page(zagara, { partner1: '<b>Mariantonietta</b>', partner2: 'Gianfrancesco' });
    expect(html).not.toContain('<b>Mariantonietta</b>');
  });
});
