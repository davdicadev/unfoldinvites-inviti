import { describe, expect, it } from 'vitest';
import { createDraft, createValidator, madreperla, madreperlaStd, renderClosingDocument, renderDocument, sectionCatalog, templates } from '../index.js';

const input = { partner1: 'Ada', partner2: 'Leo', mainDate: '2027-09-18', dayCount: 1, languages: ['it'] };
const validate = createValidator(madreperlaStd.schema);

describe('Save the Date Madreperla', () => {
  it('è registrato come prodotto a parte e usa i file di Madreperla', () => {
    expect(templates['madreperla-std']).toBe(madreperlaStd);
    expect(madreperlaStd.product).toBe('save_the_date');
    expect(madreperlaStd.dir).toBe('madreperla');
    expect(madreperlaStd.runtime).toBe(madreperla.runtime);
  });

  it('le sezioni hanno le stesse definizioni dell\'invito (niente copie che divergono)', () => {
    for (const { type } of sectionCatalog(madreperlaStd.schema)) {
      if (type === 'story') continue; // cambia solo l'etichetta nel wizard
      expect(madreperlaStd.schema.$defs[type]).toEqual(madreperla.schema.$defs[type]);
    }
    const { 'x-label': _a, ...std } = madreperlaStd.schema.$defs.story;
    const { 'x-label': _b, ...inv } = madreperla.schema.$defs.story;
    expect(std).toEqual(inv);
  });

  it('demo valida, poche sezioni, niente RSVP né livelli', () => {
    expect(validate(madreperlaStd.demo)).toEqual({ errors: [], missing: [] });
    expect(sectionCatalog(madreperlaStd.schema).map((s) => s.type)).toEqual(['cover', 'countdown', 'story', 'free', 'closing']);
    expect(madreperlaStd.demo.tier).toBeUndefined();
    expect(madreperlaStd.demo.rsvp).toBeUndefined();
  });

  it('la bozza ha un giorno solo e nessun livello', () => {
    const c = createDraft(madreperlaStd, input);
    expect(c.tier).toBeUndefined();
    expect(c.days).toEqual([{ id: 'd1', date: '2027-09-18', main: true }]);
    expect(validate(c).errors).toEqual([]);
  });

  it('un giorno solo, sezioni dell\'invito rifiutate, fino a 3 lingue', () => {
    const c = createDraft(madreperlaStd, { ...input, languages: ['it', 'en'] });
    expect(validate({ ...c, days: [...c.days, { id: 'd2', date: '2027-09-19' }] }).errors.map((e) => e.path)).toContain('/days');
    expect(validate({ ...c, sections: [...c.sections.slice(0, -1), { type: 'rsvp' }, c.sections.at(-1)] }).errors.map((e) => e.code)).toContain('unknownSection');
    expect(validate({ ...c, languages: ['it', 'en', 'fr'] }).errors.filter((e) => e.path === '/languages')).toEqual([]);
    expect(validate({ ...c, languages: ['it', 'en', 'fr', 'de'] }).errors.length).toBeGreaterThan(0);
  });

  it('testi propri sulla busta e nella pagina di chiusura', () => {
    const c = createDraft(madreperlaStd, input);
    const html = renderDocument({ template: madreperlaStd, content: c, lang: 'it', assetBase: '/t/x/' });
    expect(html).toContain('Apri il Save the Date toccando il sigillo');
    expect(html).not.toContain('data-section="rsvp"');
    const closing = renderClosingDocument({ template: madreperlaStd, content: c, assetBase: '/t/x/' });
    expect(closing).toContain('Grazie per aver atteso con noi il grande giorno');
    expect(closing).toContain('Ada');
    // L'invito resta com'era.
    expect(madreperla.strings.it['farewell.thanks']).toBe('Grazie per aver festeggiato con noi');
  });
});

describe('Save the Date 3D Pop-Up Madreperla', () => {
  it('è un prodotto a parte, con lo schema del Save the Date e la sua apertura', async () => {
    const { madreperlaPopup } = await import('../index.js');
    expect(templates['madreperla-popup']).toBe(madreperlaPopup);
    expect(madreperlaPopup.product).toBe('save_the_date_popup');
    expect(madreperlaPopup.dir).toBe('madreperla');
    expect(madreperlaPopup.runtime).toBe('main-popup.js');
    expect(madreperlaPopup.stylesheets).toContain('styles/popup.css');
    const { $id: _a, title: _b, description: _c, 'x-template': _d, ...pop } = madreperlaPopup.schema;
    const { $id: _e, title: _f, description: _g, 'x-template': _h, ...std } = madreperlaStd.schema;
    expect({ ...pop, properties: { ...pop.properties, template: null, envelope: null } })
      .toEqual({ ...std, properties: { ...std.properties, template: null, envelope: null } });
  });
  it('demo valida, bozza a un giorno, pagina che carica il biglietto pop-up', async () => {
    const { madreperlaPopup } = await import('../index.js');
    const v = createValidator(madreperlaPopup.schema);
    expect(v(madreperlaPopup.demo)).toEqual({ errors: [], missing: [] });
    const c = createDraft(madreperlaPopup, input);
    expect(c.days).toHaveLength(1);
    expect(v(c).errors).toEqual([]);
    const html = renderDocument({ template: madreperlaPopup, content: c, lang: 'it', assetBase: '/t/x/' });
    expect(html).toContain('/t/x/bundle/main-popup.js');
    expect(html).toContain('/t/x/styles/popup.css');
    expect(html).not.toContain('/t/x/main.js"');
    expect(html).toContain('Apri il biglietto toccando il sigillo');
  });

  it('il biglietto è una busta di carta chiusa che si apre e si richiude allo stesso tocco', async () => {
    const { madreperlaPopup, resolveLanguage } = await import('../index.js');
    const { renderPopup } = await import('../madreperla/effects/popup.js');
    const content = resolveLanguage(madreperlaPopup.demo, 'it');
    const ctx = madreperlaPopup.createContext(content, madreperlaPopup.strings.it);
    const out = renderPopup(ctx);
    expect(out).toContain('data-state="closed"');
    expect(out).toMatch(/class="pop__env"[\s\S]*class="wax pop__seal/);
    expect(out).toContain('aria-expanded="false"');
    expect(out).toContain('aria-label="Apri il biglietto"');
    expect(out.match(/class="pop__layer /g)).toHaveLength(3);
    expect(out).toContain('Tocca il biglietto per chiuderlo');
  });
});
