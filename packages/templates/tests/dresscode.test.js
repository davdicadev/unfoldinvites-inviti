import { describe, expect, it } from 'vitest';
import { madreperla, santorini, zagara, resolveLanguage, validatorFor } from '../index.js';

const dress = (t, extra) => {
  const content = structuredClone(t.demo);
  const s = content.sections.find((x) => x.type === 'dresscode');
  Object.assign(s, extra);
  const html = t.renderSections(t.createContext(resolveLanguage(content, 'it'), t.strings.it)).find((x) => x.type === 'dresscode' || x.markup.includes('swatches'))?.markup ?? '';
  return { content, html, names: s.palette.map((c) => c.name) };
};

describe('dress code: colori con o senza pallini', () => {
  for (const t of [madreperla, santorini, zagara]) {
    it(`${t.id}: pallini di default, solo nomi se spenti`, () => {
      const on = dress(t, {});
      expect(on.html).toContain('swatch__chip');
      const off = dress(t, { showSwatches: false });
      expect(off.html).not.toContain('swatch__chip');
      expect(off.html).toContain('swatches--names');
      for (const n of off.names) expect(off.html).toContain(n);
      expect(validatorFor(t)(off.content).errors).toEqual([]);
    });
  }
});
