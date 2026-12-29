import { describe, expect, it } from 'vitest';
import { createDraft, madreperla, renderClosingDocument, renderDocument, sampleContent } from '../index.js';

const base = { partner1: 'Sara', partner2: 'Tommaso', mainDate: '2027-09-18', dayCount: 1, languages: ['it'], tier: 'complete' };

describe('pagina di chiusura', () => {
  it('solo nomi, data e ringraziamento', () => {
    const c = createDraft(madreperla, base);
    const html = renderClosingDocument({ template: madreperla, content: c, assetBase: '/t/madreperla/v2/' });
    expect(html).toContain('Sara');
    expect(html).toContain('Sabato 18 settembre 2027');
    expect(html).toContain('Grazie per aver festeggiato con noi');
    for (const personal of ['Chiesa di San Martino', 'IT60', 'Terrazza', '<script', 'assets/photos']) expect(html).not.toContain(personal);
  });
  it('nella lingua principale', () => {
    const c = createDraft(madreperla, { ...base, languages: ['en', 'it'] });
    expect(renderClosingDocument({ template: madreperla, content: c, assetBase: '/t/x/' })).toContain('Thank you for celebrating with us');
  });
});

describe('testi d\'esempio', () => {
  it('una bozza nuova ha pagine da sistemare', () => {
    const c = createDraft(madreperla, base);
    const types = sampleContent(c, madreperla.demo).map((s) => s.type);
    expect(types).toEqual(expect.arrayContaining(['ceremony', 'story', 'gallery', 'faq', 'gifts']));
    expect(types).not.toContain('cover');
  });
  it('una pagina riscritta e con foto proprie non viene segnalata', () => {
    const c = createDraft(madreperla, base);
    const story = c.sections.find((s) => s.type === 'story');
    story.text = 'Ci siamo conosciuti a Torino, alla fermata del tram.';
    story.photos = story.photos.map((p, i) => ({ ...p, src: `upload://u/i/${i}.webp` }));
    expect(sampleContent(c, madreperla.demo).map((s) => s.type)).not.toContain('story');
  });
  it('le pagine spente non contano', () => {
    const c = createDraft(madreperla, base);
    c.sections = c.sections.map((s) => (s.type === 'faq' ? { ...s, enabled: false } : s));
    expect(sampleContent(c, madreperla.demo).map((s) => s.type)).not.toContain('faq');
  });
});

describe('pubblicazione', () => {
  it('le foto caricate diventano percorsi del sito pubblicato', () => {
    const c = createDraft(madreperla, base);
    c.sections.find((s) => s.type === 'story').photos[0].src = 'upload://u1/i1/foto.webp';
    const html = renderDocument({ template: madreperla, content: c, assetBase: '/t/madreperla/v2/', mediaBase: (p) => `/m/i1/${p.split('/').pop()}` });
    expect(html).toContain('/m/i1/foto.webp');
    expect(html).not.toContain('data-watermark');
  });
});

describe('selettore della lingua', () => {
  it('compare solo con più lingue e con link sicuri', () => {
    const c2 = createDraft(madreperla, { ...base, languages: ['it', 'en'] });
    const html = renderDocument({ template: madreperla, content: c2, lang: 'en', assetBase: '/t/', languageHref: (l) => (l === 'it' ? '?' : `?lang=${l}`) });
    expect(html).toContain('class="unfold-lang"');
    expect(html).toContain('href="?"');
    expect(html).toContain('<span aria-current="true" lang="en"');
    const c1 = createDraft(madreperla, base);
    expect(renderDocument({ template: madreperla, content: c1, assetBase: '/t/', languageHref: () => '?' })).not.toContain('class="unfold-lang"');
  });
});

describe('modulo di risposta (RSVP)', () => {
  const page = (c) => renderDocument({ template: madreperla, content: c, assetBase: '/t/' });
  it('con un giorno: una sola domanda Sì / No', () => {
    const html = page(createDraft(madreperla, base));
    expect((html.match(/name="day-d1"/g) || []).length).toBe(2);
    expect(html).not.toContain('class="field__label rsvp__days-legend"');
  });
  it('con tre giorni: Sì / No per ogni giorno, con data e nome del giorno', () => {
    const c = createDraft(madreperla, { ...base, dayCount: 3, labels: { before: 'Welcome party', main: 'Il grande giorno', after: 'Brunch' } });
    const html = page(c);
    expect(html).toContain('class="field__label rsvp__days-legend"');
    for (const d of ['d1', 'd2', 'd3']) expect(html).toContain(`name="day-${d}"`);
    expect(html).toContain('Venerdì 17 settembre · Welcome party');
    expect(html).toContain('Acconsento a condividere');
  });
});

describe('verifica anti-bot nel modulo RSVP', () => {
  const c = createDraft(madreperla, { ...base, tier: 'complete' });
  it('il widget compare solo nell\'invito pubblicato con la chiave Turnstile', () => {
    const withKey = renderDocument({ template: madreperla, content: { ...c, rsvp: { ...c.rsvp, endpoint: '/r/x', turnstileSiteKey: '0x4AAA' } }, lang: 'it', assetBase: '/t/x/' });
    expect(withKey).toContain('class="rsvp__captcha cf-turnstile" data-sitekey="0x4AAA"');
    const noKey = renderDocument({ template: madreperla, content: { ...c, rsvp: { ...c.rsvp, endpoint: '/r/x', turnstileSiteKey: null } }, lang: 'it', assetBase: '/t/x/' });
    expect(noKey).not.toContain('cf-turnstile');
    expect(withKey).toContain('/app/informativa?lang=it#ospiti');
    const preview = renderDocument({ template: madreperla, content: { ...c, rsvp: { ...c.rsvp, endpoint: null, turnstileSiteKey: '0x4AAA' } }, lang: 'it', assetBase: '/t/x/' });
    expect(preview).not.toContain('class="rsvp__captcha');
  });
});
