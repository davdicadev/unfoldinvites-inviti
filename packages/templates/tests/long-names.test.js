// Nomi lunghi in Madreperla (invito, Save the Date, Pop-Up e pagina ricordo).
// Lo schema ammette fino a 18 caratteri per nome: oltre 12 la calligrafia parte da un corpo
// più piccolo (lib/names.js) e nel browser lib/fit.js rifinisce la misura parola per parola.
import { describe, expect, it } from 'vitest';
import { createValidator, madreperla, madreperlaPopup, madreperlaStd, renderClosingDocument, renderDocument } from '../index.js';
import { LONG_NAME, longNames } from '../madreperla/lib/names.js';
import { FIT_SELECTOR } from '../madreperla/lib/fit.js';

const LONG = { partner1: 'Mariantonietta', partner2: 'Gianfrancesco' };
const MAX = { partner1: 'Anna Maria Letizia', partner2: 'Massimiliano Ugo' };
const TEMPLATES = [['invito', madreperla], ['Save the Date', madreperlaStd], ['Pop-Up', madreperlaPopup]];

function withNames(t, names) {
  const c = structuredClone(t.demo);
  Object.assign(c.couple, names);
  delete c.couple.monogram;
  return c;
}
const doc = (t, names) => renderDocument({ template: t, content: withNames(t, names), lang: 'it', assetBase: '/t/x/' });

/** Classi degli elementi il cui testo è esattamente il nome. */
function nameElements(htmlText, name) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`<(\\w+)\\b[^>]*class="([^"]*)"[^>]*>\\s*${esc}\\s*</\\1>`, 'g');
  return [...htmlText.matchAll(re)].map((m) => m[2]);
}
const fitClasses = FIT_SELECTOR.split(',').map((s) => s.trim().slice(1));

describe('Madreperla: nomi lunghi', () => {
  it('la soglia è 12 caratteri, come dice lo schema', () => {
    expect(LONG_NAME).toBe(12);
    expect(longNames({ partner1: 'Giulia', partner2: 'Marco' })).toBe(false);
    expect(longNames({ partner1: 'Massimiliano', partner2: 'Ada' })).toBe(false); // 12: ancora normale
    expect(longNames({ partner1: 'Ada', partner2: 'Mariantonietta' })).toBe(true);
    expect(longNames({ partner1: '  Ugo  ', partner2: '' })).toBe(false);
  });

  it.each(TEMPLATES)('%s: nomi da 18 caratteri sono validi', (_, t) => {
    const v = createValidator(t.schema);
    expect(v(withNames(t, MAX)).errors).toEqual([]);
    expect(v(withNames(t, { partner1: 'A'.repeat(19), partner2: 'Leo' })).errors.length).toBeGreaterThan(0);
  });

  it.each(TEMPLATES)('%s: nomi brevi, corpo normale', (_, t) => {
    const html = doc(t, { partner1: 'Giulia', partner2: 'Marco' });
    expect(html).not.toMatch(/names--long|env--long|pop--long/);
  });

  it.each([['invito', madreperla], ['Save the Date', madreperlaStd]])('%s: busta e chiusura partono da un corpo più piccolo', async (_, t) => {
    const { renderEnvelope } = await import('../madreperla/effects/envelope.js');
    const { resolveLanguage } = await import('../index.js');
    const ctx = t.createContext(resolveLanguage(withNames(t, LONG), 'it'), t.strings.it);
    expect(renderEnvelope(ctx)).toContain('class="env env--long"');
    expect(doc(t, LONG)).toMatch(/class="names closing__names names--long"/);
  });

  it('Pop-Up: busta e strato con i nomi partono da un corpo più piccolo', async () => {
    const { renderPopup } = await import('../madreperla/effects/popup.js');
    const { resolveLanguage } = await import('../index.js');
    const content = resolveLanguage(withNames(madreperlaPopup, LONG), 'it');
    const ctx = madreperlaPopup.createContext(content, madreperlaPopup.strings.it);
    expect(renderPopup(ctx)).toContain('class="sec pop pop--long"');
    expect(doc(madreperlaPopup, LONG)).toContain('names--long');
  });

  it('busta dell\'invito: ogni nome ha una classe che lib/fit.js sa adattare', async () => {
    const { renderEnvelope } = await import('../madreperla/effects/envelope.js');
    const { resolveLanguage } = await import('../index.js');
    for (const names of [LONG, MAX]) {
      const ctx = madreperla.createContext(resolveLanguage(withNames(madreperla, names), 'it'), madreperla.strings.it);
      const html = renderEnvelope(ctx);
      for (const n of [names.partner1, names.partner2]) {
        const cls = nameElements(html, n);
        expect(cls.length).toBeGreaterThanOrEqual(2); // sul lembo e sul biglietto
        cls.forEach((c) => expect(c.split(' ').some((x) => fitClasses.includes(x)), c).toBe(true));
      }
    }
  });

  it.each(TEMPLATES)('%s: ogni nome in pagina ha una classe che lib/fit.js sa adattare', async (_, t) => {
    let html = doc(t, MAX);
    if (t === madreperlaPopup) {
      const { renderPopup } = await import('../madreperla/effects/popup.js');
      const { resolveLanguage } = await import('../index.js');
      html += renderPopup(t.createContext(resolveLanguage(withNames(t, MAX), 'it'), t.strings.it));
    }
    for (const n of [MAX.partner1, MAX.partner2]) {
      const cls = nameElements(html, n);
      expect(cls.length).toBeGreaterThan(0);
      cls.forEach((c) => expect(c.split(' ').some((x) => fitClasses.includes(x)), `"${n}" in class="${c}"`).toBe(true));
    }
  });

  it.each(TEMPLATES)('%s: la pagina ricordo, senza script, riduce i nomi lunghi', (_, t) => {
    const html = renderClosingDocument({ template: t, content: withNames(t, LONG), lang: 'it', assetBase: '/t/x/' });
    expect(html).toContain('farewell__names farewell__names--long');
    const short = renderClosingDocument({ template: t, content: withNames(t, { partner1: 'Giulia', partner2: 'Marco' }), lang: 'it', assetBase: '/t/x/' });
    expect(short).not.toContain('farewell__names--long');
  });

  it('i nomi lunghi restano testo: niente codice iniettato', () => {
    const html = doc(madreperla, { partner1: '<b>Mariantonietta</b>', partner2: 'Gianfrancesco' });
    expect(html).not.toContain('<b>Mariantonietta</b>');
  });
});
