import { describe, expect, it } from 'vitest';
import {
  createValidator, getTemplate, madreperla, madreperlaStd, madreperlaPopup, renderClosingDocument,
  renderDocument, sectionCatalog, sampleContent, zagara, zagaraStd, zagaraPopup,
} from '../index.js';

const clone = (x) => structuredClone(x);
const tiers = (t) => Object.fromEntries(sectionCatalog(t.schema).map((s) => [s.type, s.tier]));

function quiet(fn) {
  const warn = [];
  const orig = console.warn;
  console.warn = (m) => warn.push(m);
  try { fn(); } finally { console.warn = orig; }
  return warn;
}

describe('Zagara · invito', () => {
  const validate = createValidator(zagara.schema);
  const doc = (content, extra = {}) => renderDocument({ template: zagara, content, assetBase: '/t/zagara/', ...extra });

  it('è nel registro come invito', () => {
    expect(getTemplate('zagara')).toBe(zagara);
    expect(zagara.product).toBe('invitation');
    expect(zagara.bundle).toBe(true);
  });

  it('ha le stesse sezioni di Madreperla, con gli stessi livelli', () => {
    expect(tiers(zagara)).toEqual(tiers(madreperla));
  });

  it('i contenuti di esempio sono validi e completi', () => {
    expect(validate(zagara.demo)).toEqual({ errors: [], missing: [] });
  });

  it('le traduzioni hanno le stesse chiavi', () => {
    expect(Object.keys(zagara.strings.en).sort()).toEqual(Object.keys(zagara.strings.it).sort());
  });

  it('compone tutte le sezioni della demo senza chiavi mancanti', () => {
    const warn = quiet(() => {
      for (const lang of ['it', 'en']) {
        const html = doc(zagara.demo, { lang });
        for (const s of zagara.demo.sections) expect(html).toContain(`data-section="${s.type}"`);
        expect(html).toContain('class="day-marker"');
        expect(html).toContain('class="band band--tall"');
      }
    });
    expect(warn).toEqual([]);
  });

  it('fascia di maioliche in testa alle sezioni, non su copertina, countdown e finale', () => {
    const html = doc(zagara.demo);
    const secs = [...html.matchAll(/<section id="[^"]+" class="sec sec--(\w+)[^"]*" data-section="\w+">(<div class="band)?/g)].map((m) => [m[1], Boolean(m[2])]);
    for (const [type, band] of secs) {
      if (['countdown', 'closing'].includes(type)) expect(band).toBe(false);
      else if (type !== 'cover') expect(band).toBe(true);
    }
    expect(html).toContain('sec sec--welcome tone-dark');
  });

  it('Essential nasconde le sezioni Complete', () => {
    const c = clone(zagara.demo);
    c.tier = 'essential';
    const html = doc(c);
    for (const t of ['gallery', 'rsvp', 'gifts', 'faq', 'scratch', 'travel', 'welcome']) expect(html).not.toContain(`data-section="${t}"`);
    expect(html).toContain('data-section="ceremony"');
  });

  it('copertina: senza foto la baia dipinta, con foto la foto nell\'arco', () => {
    expect(doc(zagara.demo)).toContain('data-bay');
    const c = clone(zagara.demo);
    c.sections[0].photo = { src: 'assets/photos/foto-01-v.webp', alt: 'Giulia e Matteo', width: 576, height: 768 };
    const html = doc(c);
    expect(html).toContain('arch--photo');
    expect(html).toContain('/t/zagara/assets/photos/foto-01-v.webp');
  });

  it('programma: vignette scelte dal titolo', () => {
    const html = doc(zagara.demo);
    for (const v of ['anelli', 'calici', 'tavola', 'torta', 'ballo', 'fuochi']) expect(html).toContain(`vig--${v}`);
  });

  it('gratta e scopri: giorno, mese e anno del grande giorno', () => {
    const html = doc(zagara.demo);
    expect(html).toMatch(/disc__num">12</);
    expect(html).toMatch(/disc__num">06</);
    expect(html).toMatch(/disc__num disc__num--year">2027</);
  });

  it('nomi lunghi: corpo più piccolo', () => {
    const c = clone(zagara.demo);
    c.couple.partner1 = 'Massimiliano';
    expect(doc(c)).toContain('names names--long');
  });

  it('i testi degli sposi non possono iniettare codice', () => {
    const c = clone(zagara.demo);
    c.couple.partner1 = '<img src=x onerror=alert(1)>';
    c.sections.find((s) => s.type === 'dresscode').palette[0].color = 'red;background:url(x)';
    const html = doc(c);
    expect(html).not.toContain('<img src=x');
    expect(html).not.toMatch(/style="background:red/);
  });

  it('arabo: pagina da destra a sinistra', () => {
    const c = clone(zagara.demo);
    c.languages = ['ar'];
    const html = doc(c, { lang: 'ar' });
    expect(html).toContain('dir="rtl"');
  });

  it('le foto d\'esempio sono riconosciute come da sostituire', () => {
    const c = sampleContent(zagara.demo, zagara.schema);
    expect(Array.isArray(c) ? c.length : Object.keys(c).length).toBeGreaterThan(0);
  });

  it('pagina di chiusura: nomi, ringraziamento e frase del ricordo', () => {
    const html = renderClosingDocument({ template: zagara, content: zagara.demo, assetBase: '/t/zagara/' });
    expect(html).toContain('farewell__thanks');
    expect(html).toContain('farewell__text');
    expect(html).not.toContain('IBAN');
  });
});

describe('Zagara · Save the Date e Pop-Up', () => {
  for (const [t, ref, product, runtime] of [
    [zagaraStd, madreperlaStd, 'save_the_date', 'main-std.js'],
    [zagaraPopup, madreperlaPopup, 'save_the_date_popup', 'main-popup.js'],
  ]) {
    const doc = (content, extra = {}) => renderDocument({ template: t, content, assetBase: '/t/zagara/', ...extra });

    it(`${t.id}: nel registro, file nella cartella di Zagara`, () => {
      expect(getTemplate(t.id)).toBe(t);
      expect(t.product).toBe(product);
      expect(t.dir).toBe('zagara');
      expect(t.runtime).toBe(runtime);
    });

    it(`${t.id}: stesse sezioni del Save the Date di Madreperla`, () => {
      expect(tiers(t)).toEqual(tiers(ref));
    });

    it(`${t.id}: demo valida, traduzioni allineate`, () => {
      expect(createValidator(t.schema)(t.demo)).toEqual({ errors: [], missing: [] });
      expect(Object.keys(t.strings.en).sort()).toEqual(Object.keys(t.strings.it).sort());
    });

    it(`${t.id}: compone tutte le sezioni (data grande, fascia del countdown, chiusura scura)`, () => {
      const warn = quiet(() => {
        for (const lang of ['it', 'en']) {
          const html = doc(t.demo, { lang });
          for (const s of t.demo.sections) expect(html).toContain(`data-section="${s.type}"`);
          expect(html).toContain('bigdate__day');
          expect(html).toContain('cdband');
          expect(html).toContain('sec sec--closing tone-dark');
          expect(html).toContain('data-replay');
          expect(html).toContain(runtime);
        }
      });
      expect(warn).toEqual([]);
    });
  }

  it('il Pop-Up usa il foglio del biglietto, non quello della busta', () => {
    expect(zagaraPopup.stylesheets).toContain('styles/popup.css');
    expect(zagaraPopup.stylesheets).not.toContain('styles/opening.css');
    expect(zagaraStd.stylesheets).toContain('styles/opening.css');
  });
});
