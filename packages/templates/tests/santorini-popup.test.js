import { describe, expect, it } from 'vitest';
import { createDraft, createValidator, includedDraft, renderDocument, resolveLanguage, santorini, santoriniPopup, santoriniStd, sectionCatalog } from '../index.js';
import { createContext } from '../madreperla/lib/context.js';
import { renderPopup } from '../santorini/effects/popup.js';

const validate = createValidator(santoriniPopup.schema);
const ctx = (content, lang = 'it') => createContext(resolveLanguage(content, lang), santoriniPopup.strings[lang]);

describe('Pop-Up 3D Santorini', () => {
  it('demo valida, stesse sezioni del Save the Date, foglio della cartolina al posto della porta', () => {
    expect(validate(santoriniPopup.demo)).toEqual({ errors: [], missing: [] });
    expect(sectionCatalog(santoriniPopup.schema)).toEqual(sectionCatalog(santoriniStd.schema));
    expect(santoriniPopup.stylesheets).toContain('styles/popup.css');
    expect(santoriniPopup.stylesheets).not.toContain('styles/door.css');
    expect(Object.keys(santoriniPopup.strings.en).sort()).toEqual(Object.keys(santoriniPopup.strings.it).sort());
    const html = renderDocument({ template: santoriniPopup, content: santoriniPopup.demo, lang: 'it', assetBase: '/t/santorini/' });
    expect(html).toContain('main-popup.js');
  });

  it('nasce dai dati dell\'invito', () => {
    const inv = createDraft(santorini, { partner1: 'Ada', partner2: 'Leo', mainDate: '2027-09-18', dayCount: 1, languages: ['it', 'en'], tier: 'complete' });
    expect(validate(includedDraft(santoriniPopup, inv)).errors).toEqual([]);
  });

  it('la cartolina: nomi, data e testi nella lingua; nomi lunghi e caratteri speciali', () => {
    const it_ = renderPopup(ctx(santoriniPopup.demo));
    expect(it_).toContain('Tocca la cartolina per aprirla');
    expect(it_).toContain('class="pop"');
    expect(renderPopup(ctx(santoriniPopup.demo, 'en'))).toContain('The formal invitation will follow soon');
    const long = renderPopup(ctx({ ...santoriniPopup.demo, couple: { partner1: 'Maria Vittoria', partner2: '<b>Gianfrancesco' } }));
    expect(long).toContain('pop--long');
    expect(long).not.toContain('<b>Gian');
  });
});
