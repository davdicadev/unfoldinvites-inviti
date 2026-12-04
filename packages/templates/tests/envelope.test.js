import { describe, expect, it } from 'vitest';
import { madreperla } from '../index.js';
import { monogramInitials, monogramLayout, renderEnvelope, MONOGRAM_FIT } from '../madreperla/effects/envelope.js';

const ctx = (couple) => {
  const content = structuredClone(madreperla.demo);
  Object.assign(content.couple, couple);
  return madreperla.createContext(content, madreperla.strings.it);
};

describe('busta di Madreperla', () => {
  it('ricava le iniziali dal monogramma o dai nomi', () => {
    expect(monogramInitials({ monogram: 'G M' })).toEqual(['G', 'M']);
    expect(monogramInitials({ monogram: 'g & m' })).toEqual(['G', 'M']);
    expect(monogramInitials({ monogram: 'GM' })).toEqual(['G', 'M']);
    expect(monogramInitials({ monogram: '', partner1: 'Élodie', partner2: 'Luca' })).toEqual(['É', 'L']);
  });

  it('corregge posizione e corpo delle maiuscole larghe, non le altre', () => {
    const [g, m] = monogramLayout(['G', 'M']);
    expect(g).toEqual({ char: 'G', x: 34, y: 78, size: 64 });
    expect(m).toEqual({ char: 'M', x: 33, y: 130, size: 52 });
    const [w1] = monogramLayout(['W', 'A']);
    expect(w1.size).toBeLessThan(64);
    for (const c of ['M', 'W', 'N', 'H']) expect(MONOGRAM_FIT[c]).toBeDefined();
  });

  it('disegna sigillo fotografico, monogramma in rilievo e carta goffrata', () => {
    const out = renderEnvelope(ctx({ monogram: 'A L' }));
    expect(out).toContain('sigillo-ceralacca.webp');
    // un sigillo solo, intero, sul lembo; tre copie del monogramma (ombra, luce, lettera)
    expect(out.match(/class="env__seal"/g)).toHaveLength(1);
    expect(out).toMatch(/class="env__flap-front">[\s\S]*class="env__seal"/);
    expect(out.match(/stroke-width="0.45"/g)).toHaveLength(3);
    expect(out).toContain('>A</text>');
    expect(out).toContain('env__piece--b');
    expect(out).toContain('rx="92" ry="110"');
  });

  it('applica escape alle iniziali', () => {
    const out = renderEnvelope(ctx({ monogram: '', partner1: '<b>', partner2: 'x' }));
    expect(out).not.toContain('<b>');
  });
});

describe('sigillo della chiusura', () => {
  it('usa il sigillo fotografico con il monogramma, non più quello vettoriale', async () => {
    const { render } = await import('../madreperla/sections/closing.js');
    const content = structuredClone(madreperla.demo);
    Object.assign(content.couple, { monogram: 'M W' });
    const c = madreperla.createContext(content, madreperla.strings.it);
    const out = String(render({ message: 'Ciao', signoff: 'Con affetto' }, c).value);
    expect(out).toContain('class="wax closing__seal"');
    expect(out).not.toContain('p-seal-edge');
    expect(out).toContain('>W</text>');
  });
});
