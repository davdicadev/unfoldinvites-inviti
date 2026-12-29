import { describe, expect, it } from 'vitest';
import { createDraft, createValidator, includedDraft, includedTemplate, renderDocument, santorini, santoriniStd, sectionCatalog, templates } from '../index.js';

const validate = createValidator(santoriniStd.schema);

describe('Save the Date Santorini', () => {
  it('stesse sezioni dell\'invito, demo valida, un giorno e niente RSVP', () => {
    expect(templates['santorini-std']).toBe(santoriniStd);
    expect(validate(santoriniStd.demo)).toEqual({ errors: [], missing: [] });
    expect(sectionCatalog(santoriniStd.schema).map((s) => s.type)).toEqual(['cover', 'countdown', 'story', 'free', 'closing']);
    for (const [k, def] of Object.entries(santoriniStd.schema.$defs)) {
      expect({ ...def, 'x-label': 0 }).toEqual({ ...santorini.schema.$defs[k], 'x-label': 0 });
    }
    expect(santoriniStd.demo.rsvp).toBeUndefined();
  });

  it('copertina con la data grande, calendario e nuova apertura; l\'invito non cambia', () => {
    const std = renderDocument({ template: santoriniStd, content: santoriniStd.demo, lang: 'it', assetBase: '/t/x/' });
    expect(std).toContain('<span>18</span><span>09</span><span>2027</span>');
    expect(std).toContain('data-replay');
    expect(std).toContain('save-the-date.ics');
    expect(std).toContain('Sabato 18 settembre 2027');
    const inv = renderDocument({ template: santorini, content: santorini.demo, lang: 'it', assetBase: '/t/x/' });
    expect(inv).not.toMatch(/data-replay|cover__big|save-the-date\.ics/);
  });

  it('nasce dai dati dell\'invito Complete e si apre con la porta', () => {
    const inv = createDraft(santorini, { partner1: 'Ada', partner2: 'Leo', mainDate: '2027-09-18', dayCount: 2, languages: ['it', 'en'], tier: 'complete' });
    expect(includedTemplate(templates, santorini, 'save_the_date')).toBe(santoriniStd);
    const c = includedDraft(santoriniStd, inv);
    expect(validate(c).errors).toEqual([]);
    expect(c.days).toHaveLength(1);
    const html = renderDocument({ template: santoriniStd, content: c, lang: 'it', assetBase: '/t/x/' });
    expect(html).toContain('Ada');
    expect(html).toContain('Save the Date');
    expect(html).not.toContain('data-section="rsvp"');
  });
});
