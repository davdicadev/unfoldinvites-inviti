import { describe, expect, it } from 'vitest';
import { createDraft, madreperla, renderDocument, santorini, switchTemplate, validatorFor, zagara } from '../index.js';

const all = [madreperla, santorini, zagara];
const draft = (t, languages = ['it', 'en']) => createDraft(t, { partner1: 'Nora', partner2: 'Elia', mainDate: '2027-10-02', dayCount: 3, languages, tier: 'complete', labels: {} });
const section = (c, type) => c.sections.find((s) => s.type === type);

describe('cambio busta', () => {
  for (const from of all) {
    for (const to of all.filter((t) => t !== from)) {
      it(`${from.id} → ${to.id}: valido, con i dati degli sposi e senza file dell'altra collezione`, () => {
        const c = draft(from);
        section(c, 'story').text = { it: 'La nostra storia vera', en: 'Our real story' };
        section(c, 'ceremony').events[0].venue = 'Villa Vera';
        section(c, 'gallery').photos = [{ src: 'upload://a/b.webp', w: 800, h: 600, alt: 'Noi' }, ...section(c, 'gallery').photos];
        const { content } = switchTemplate(c, from, to, validatorFor(to));
        expect(validatorFor(to)(content)).toEqual({ errors: [], missing: [] });
        expect(content.template).toBe(to.id);
        expect(content.couple.partner1).toBe('Nora');
        expect(content.days).toEqual(c.days);
        expect(section(content, 'story').text).toEqual(section(c, 'story').text);
        expect(section(content, 'ceremony').events[0].venue).toBe('Villa Vera');
        expect(section(content, 'gallery').photos[0].src).toBe('upload://a/b.webp');
        const demo = JSON.stringify(to.demo);
        for (const [src] of JSON.stringify(content).matchAll(/"assets\/[^"]+"/g)) expect(demo).toContain(src);
        for (const lang of ['it', 'en']) expect(() => renderDocument({ template: to, content, lang, assetBase: '/t/', mediaBase: '/m/' })).not.toThrow();
      });
    }
  }

  it('segnala le sezioni dove un testo era troppo lungo o c\'erano troppe foto', () => {
    const c = draft(santorini, ['it']);
    section(c, 'scratch').message = 'Ci sposiamo davvero noi';
    const back = switchTemplate(c, santorini, madreperla, validatorFor(madreperla));
    expect(back.adjusted).toContain('scratch');
    const m = draft(madreperla, ['it']);
    section(m, 'story').photos = [1, 2, 3].map((n) => ({ src: `upload://a/${n}.webp`, w: 800, h: 600, alt: 'Noi' }));
    const s = switchTemplate(m, madreperla, santorini, validatorFor(santorini));
    expect(section(s.content, 'story').photos).toHaveLength(1);
    expect(s.adjusted).toContain('story');
  });
});
