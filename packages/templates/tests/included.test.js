import { describe, expect, it } from 'vitest';
import { createDraft, includedDraft, includedTemplate, INCLUDED_PRODUCTS, renderDocument, templates, validatorFor } from '../index.js';

function invitation(template) {
  const c = createDraft(template, { partner1: 'Anna', partner2: 'Luca', mainDate: '2027-09-18', dayCount: 2, languages: ['it', 'en'], tier: 'complete' });
  return { ...c, event: { ...c.event, start: '2027-09-18T17:30:00+02:00', place: 'Villa Arconati · Castellazzo di Bollate', city: 'Bollate' } };
}

describe('Save the Date e Pop-Up inclusi nel Complete', () => {
  it('stessa collezione; dove il prodotto manca, niente', () => {
    expect(includedTemplate(templates, templates.madreperla, 'save_the_date')?.id).toBe('madreperla-std');
    expect(includedTemplate(templates, templates.zagara, 'save_the_date_popup')?.id).toBe('zagara-popup');
    expect(includedTemplate(templates, templates.santorini, 'save_the_date_popup')?.id).toBe('santorini-popup');
    const { 'santorini-popup': _, ...others } = templates;
    expect(includedTemplate(others, templates.santorini, 'save_the_date_popup')).toBeNull();
  });

  for (const id of ['madreperla', 'zagara']) {
    for (const product of INCLUDED_PRODUCTS) {
      it(`${id} · ${product}: nomi, data, luogo e lingue dall'invito, contenuti validi`, () => {
        const t = includedTemplate(templates, templates[id], product);
        const c = includedDraft(t, invitation(templates[id]));
        expect(validatorFor(t)(c).errors).toEqual([]);
        expect(c.couple).toMatchObject({ partner1: 'Anna', partner2: 'Luca', monogram: 'A L' });
        expect(c.event.start).toBe('2027-09-18T17:30:00+02:00');
        expect(c.event.place.startsWith('Villa Arconati')).toBe(true);
        expect(c.event.place.length).toBeLessThanOrEqual(t.schema.properties.event.properties.place.maxLength);
        expect(c.event.city).toBe('Bollate');
        expect(c.languages).toEqual(['it', 'en']);
        expect(c.tier).toBeUndefined();
        const html = renderDocument({ template: t, content: c, lang: 'it', assetBase: '/t/x/' });
        expect(html).toContain('Anna');
        expect(html).not.toMatch(/Giulia|undefined|NaN/);
      });
    }
  }
});
