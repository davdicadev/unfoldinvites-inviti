import { describe, expect, it } from 'vitest';
import {
  createValidator, getTemplate, madreperla, missingTranslations, pickText,
  renderDocument, resolveLanguage, safeJson, sectionCatalog,
} from '../index.js';

const clone = (x) => structuredClone(x);
const validate = createValidator(madreperla.schema);
const doc = (content, extra = {}) => renderDocument({ template: madreperla, content, assetBase: '/t/madreperla/', ...extra });

describe('registro', () => {
  it('trova Madreperla e nient\'altro', () => {
    expect(getTemplate('madreperla')).toBe(madreperla);
    expect(getTemplate('__proto__')).toBeNull();
    expect(getTemplate('inesistente')).toBeNull();
  });
  it('il catalogo delle sezioni viene dallo schema', () => {
    const cat = sectionCatalog(madreperla.schema);
    expect(cat.map((s) => s.type)).toContain('welcome');
    expect(cat.find((s) => s.type === 'gallery').tier).toBe('complete');
    expect(cat.find((s) => s.type === 'ceremony').tier).toBe('essential');
    expect(cat.find((s) => s.type === 'cover').fixed).toBe('first');
  });
});

describe('validazione', () => {
  it('i contenuti di esempio sono validi e completi', () => {
    expect(validate(madreperla.demo)).toEqual({ errors: [], missing: [] });
  });
  it('un campo troppo lungo è un errore, un campo vuoto è solo "mancante"', () => {
    const c = clone(madreperla.demo);
    c.couple.partner1 = 'x'.repeat(200);
    delete c.couple.partner2;
    const r = validate(c);
    expect(r.errors.some((e) => e.path === '/couple/partner1')).toBe(true);
    expect(r.missing.some((e) => e.path === '/couple/partner2')).toBe(true);
  });
  it('un testo tradotto deve usare codici di lingua validi', () => {
    const c = clone(madreperla.demo);
    c.sections[0].intro = { it: 'Ciao', xx: 'Hi' };
    expect(validate(c).errors.some((e) => e.path.startsWith('/sections/0/intro'))).toBe(true);
  });
  it('Essential: al massimo una lingua e niente sezioni Complete', () => {
    const c = clone(madreperla.demo);
    c.tier = 'essential';
    const codes = validate(c).errors.map((e) => e.code);
    expect(codes).toContain('tierLanguages');
    expect(codes).toContain('tierSection');
  });
  it('serve un solo grande giorno e i giorni delle sezioni devono esistere', () => {
    const c = clone(madreperla.demo);
    c.days.forEach((d) => { d.main = false; });
    c.sections.find((s) => s.type === 'welcome').day = 'd3';
    const r = validate(c);
    expect(r.missing.map((e) => e.code)).toContain('mainDay');
    expect(r.errors.map((e) => e.code)).toContain('unknownDay');
  });
  it('copertina prima, chiusura ultima', () => {
    const c = clone(madreperla.demo);
    c.sections.reverse();
    const codes = validate(c).errors.map((e) => e.code);
    expect(codes).toEqual(expect.arrayContaining(['coverFirst', 'closingLast']));
  });
  it('una sezione sconosciuta viene segnalata', () => {
    const c = clone(madreperla.demo);
    c.sections.splice(1, 0, { type: 'script-malevolo' });
    expect(validate(c).errors.map((e) => e.code)).toContain('unknownSection');
  });
});

describe('lingue', () => {
  it('sceglie la lingua, poi la principale', () => {
    expect(pickText({ it: 'Ciao', en: 'Hello' }, 'en', 'it')).toBe('Hello');
    expect(pickText({ it: 'Ciao', en: '' }, 'en', 'it')).toBe('Ciao');
    expect(pickText('Solo italiano', 'en', 'it')).toBe('Solo italiano');
  });
  it('risolve tutti i testi e imposta la direzione', () => {
    const r = resolveLanguage(madreperla.demo, 'en');
    expect(r.sections[0].intro).toBe('Together with their families');
    expect(r.meta.lang).toBe('en');
    expect(resolveLanguage({ ...madreperla.demo, languages: ['ar'] }, 'ar').meta.dir).toBe('rtl');
  });
  it('trova i testi ancora da tradurre', () => {
    const missing = missingTranslations(madreperla.demo, madreperla.schema);
    expect(missing.length).toBeGreaterThan(0);
    expect(missing.every((m) => m.lang === 'en')).toBe(true);
    // la copertina è già tradotta nei contenuti di esempio
    expect(missing.some((m) => m.path === '/sections/0/intro')).toBe(false);
    expect(missingTranslations({ ...madreperla.demo, languages: ['it'] }, madreperla.schema)).toEqual([]);
  });
});

describe('pagina dell\'invito', () => {
  it('compone tutte le sezioni attive con il separatore dei giorni', () => {
    const html = doc(madreperla.demo, { lang: 'it' });
    expect(html).toContain('<html lang="it" dir="ltr" class="is-booting">');
    expect(doc(madreperla.demo, { lang: 'it', open: true })).toContain('<html lang="it" dir="ltr">');
    expect(html).toContain('id="giorno-d1"');
    expect(html).toContain('id="giorno-d2"');
    expect((html.match(/<section /g) || []).length).toBe(madreperla.demo.sections.length);
    expect(html).toContain('noindex');
  });
  it('un giorno solo: nessun separatore', () => {
    const c = clone(madreperla.demo);
    c.days = [{ id: 'd2', date: '2027-06-12', main: true }];
    c.sections = c.sections.filter((s) => s.type !== 'welcome');
    expect(doc(c)).not.toContain('class="day-marker"');
  });
  it('Essential nasconde le sezioni Complete', () => {
    const c = clone(madreperla.demo);
    c.tier = 'essential';
    const html = doc(c);
    expect(html).not.toContain('data-section="gallery"');
    expect(html).not.toContain('data-section="rsvp"');
    expect(html).toContain('data-section="ceremony"');
  });
  it('le sezioni spente non compaiono', () => {
    const c = clone(madreperla.demo);
    c.sections.find((s) => s.type === 'faq').enabled = false;
    expect(doc(c)).not.toContain('data-section="faq"');
  });
  it('i testi degli sposi non possono iniettare codice', () => {
    const c = clone(madreperla.demo);
    c.couple.partner1 = '<img src=x onerror=alert(1)>';
    c.meta.title = '</title><script>alert(1)</script>';
    c.sections[0].intro = '</script><script>alert(2)</script>';
    const html = doc(c);
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
  it('i dati incorporati non chiudono lo script', () => {
    expect(safeJson({ a: '</script><script>x</script>' })).not.toContain('</script>');
    expect(JSON.parse(safeJson({ a: '</script> ' })).a).toBe('</script> ');
  });
  it('la filigrana c\'è solo in anteprima', () => {
    expect(doc(madreperla.demo, { watermark: 'Anteprima' })).toContain('data-watermark');
    expect(doc(madreperla.demo)).not.toContain('data-watermark');
  });
  it('gli asset del template diventano URL completi', () => {
    const html = doc(madreperla.demo, { assetBase: 'https://cdn.esempio.test/t/madreperla/v2' });
    expect(html).toContain('https://cdn.esempio.test/t/madreperla/v2/styles/tokens.css');
    expect(html).toContain('https://cdn.esempio.test/t/madreperla/v2/assets/photos/');
  });
  it('una lingua non prevista ripiega sulla principale', () => {
    expect(doc(madreperla.demo, { lang: 'fr' })).toContain('<html lang="it"');
  });
});

describe('foto caricate', () => {
  it('upload:// diventa un URL del sito, mai un percorso grezzo', () => {
    const c = clone(madreperla.demo);
    c.sections.find((s) => s.type === 'story').photos[0].src = 'upload://u1/i1/foto.webp';
    expect(doc(c, { mediaBase: '/frame/media/' })).toContain('/frame/media/u1/i1/foto.webp');
    expect(doc(c)).not.toContain('upload://');
  });
});
