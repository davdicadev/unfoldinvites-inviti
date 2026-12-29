import { describe, expect, it } from 'vitest';
import { madreperla, renderDocument, santorini, zagara } from '../index.js';

const base = { assetBase: '/t/x/', lang: 'it' };
describe('marchio dello studio', () => {
  for (const template of [madreperla, santorini, zagara]) {
    it(`${template.id}: sulla busta e in chiusura, solo se c'è`, () => {
      const without = renderDocument({ ...base, template, content: template.demo });
      expect(without).not.toContain('unfold-brand');
      const page = renderDocument({ ...base, template, content: template.demo, brand: { name: 'Atelier <Lago>', logo: '/_u/b/x.webp', href: 'https://atelier.example/?a="b' } });
      expect(page).toContain('Curato da Atelier &lt;Lago&gt;');
      expect(page).toContain('class="unfold-brand-seal"');
      expect(page).toContain('href="https://atelier.example/?a=&quot;b"');
      expect(page.indexOf('class="unfold-brand"')).toBeLessThan(page.indexOf('closing__signature"'));
    });
  }
  it('un indirizzo non https non diventa un link', () => {
    const page = renderDocument({ ...base, template: madreperla, content: madreperla.demo, brand: { name: 'X', href: 'javascript:alert(1)' } });
    expect(page).not.toContain('javascript:');
  });
});
