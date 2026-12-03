import { describe, expect, it } from 'vitest';
import {
  createValidator, getTemplate, madreperla, renderClosingDocument,
  renderDocument, santorini, sectionCatalog, sampleContent,
} from '../index.js';

const clone = (x) => structuredClone(x);
const validate = createValidator(santorini.schema);
const doc = (content, extra = {}) => renderDocument({ template: santorini, content, assetBase: '/t/santorini/', ...extra });

describe('Santorini', () => {
  it('è nel registro come invito', () => {
    expect(getTemplate('santorini')).toBe(santorini);
    expect(santorini.product).toBe('invitation');
  });

  it('ha le stesse sezioni di Madreperla, con gli stessi livelli', () => {
    const tiers = (t) => Object.fromEntries(sectionCatalog(t.schema).map((s) => [s.type, s.tier]));
    expect(tiers(santorini)).toEqual(tiers(madreperla));
  });

  it('i contenuti di esempio sono validi e completi', () => {
    expect(validate(santorini.demo)).toEqual({ errors: [], missing: [] });
  });

  it('le traduzioni hanno le stesse chiavi', () => {
    expect(Object.keys(santorini.strings.en).sort()).toEqual(Object.keys(santorini.strings.it).sort());
  });

  it('compone tutte le sezioni della demo senza chiavi mancanti', () => {
    const warn = [];
    const orig = console.warn;
    console.warn = (m) => warn.push(m);
    try {
      for (const lang of ['it', 'en']) {
        const html = doc(santorini.demo, { lang });
        for (const s of santorini.demo.sections) expect(html).toContain(`data-section="${s.type}"`);
        expect(html).toContain('class="day-marker tone-dark"');
      }
    } finally {
      console.warn = orig;
    }
    expect(warn).toEqual([]);
  });

  it('Sabbia e Calce si alternano; copertina e chiusura su Calce', () => {
    const html = doc(santorini.demo);
    const surfaces = [...html.matchAll(/class="sec sec--(\w+) surface-(\w+)/g)].map((m) => [m[1], m[2]]);
    expect(surfaces[0]).toEqual(['cover', 'lime']);
    expect(surfaces.at(-1)).toEqual(['closing', 'lime']);
    const middle = surfaces.slice(1, -1).map(([, s]) => s);
    middle.forEach((s, i) => expect(s).toBe(i % 2 ? 'lime' : 'sand'));
  });

  it('Essential nasconde le sezioni Complete', () => {
    const c = clone(santorini.demo);
    c.tier = 'essential';
    const html = doc(c);
    for (const t of ['gallery', 'rsvp', 'gifts', 'faq', 'scratch', 'travel', 'welcome']) expect(html).not.toContain(`data-section="${t}"`);
    expect(html).toContain('data-section="ceremony"');
  });

  it('copertina con foto: cornice ad arco e nomi su una riga', () => {
    const c = clone(santorini.demo);
    c.sections[0].photo = { src: 'assets/photos/foto-01-v.webp', alt: 'Sofia e Andrea', width: 576, height: 768 };
    const html = doc(c);
    expect(html).toContain('cover--photo');
    expect(html).toContain('names--inline');
    expect(html).toContain('/t/santorini/assets/photos/foto-01-v.webp');
  });

  it('nomi lunghi: corpo più piccolo', () => {
    const c = clone(santorini.demo);
    c.couple.partner1 = 'Massimiliano';
    expect(doc(c)).toContain('names names--long');
  });

  it('i testi degli sposi non possono iniettare codice', () => {
    const c = clone(santorini.demo);
    c.couple.partner1 = '<img src=x onerror=alert(1)>';
    c.sections.find((s) => s.type === 'dresscode').palette[0].color = 'red;background:url(x)';
    const html = doc(c);
    expect(html).not.toContain('<img src=x');
    expect(html).not.toMatch(/style="background:red/);
  });

  it('le foto d\'esempio sono riconosciute come da sostituire', () => {
    const c = sampleContent ? sampleContent(santorini.demo, santorini.schema) : [];
    expect(Array.isArray(c) ? c.length : Object.keys(c).length).toBeGreaterThan(0);
  });

  it('pagina di chiusura: nomi, ringraziamento e frase del ricordo', () => {
    const html = renderClosingDocument({ template: santorini, content: santorini.demo, assetBase: '/t/santorini/' });
    expect(html).toContain('farewell__thanks');
    expect(html).toContain('farewell__text');
    expect(html).not.toContain('IBAN');
  });
});
