import { describe, expect, it } from 'vitest';
import { madreperla, resolveLanguage } from '../index.js';

const render = (content) => madreperla.renderSections(madreperla.createContext(resolveLanguage(content, 'it'), madreperla.strings.it)).map((x) => x.markup);

describe('Madreperla su più giorni', () => {
  it('non ripete titolo e data tra il separatore del giorno e il welcome party', () => {
    const content = structuredClone(madreperla.demo);
    const out = render(content);
    const marker = out.find((m) => m.includes('id="giorno-d1"'));
    const welcome = out.find((m) => m.includes('data-section="welcome"'));
    expect(marker).not.toContain('day-marker__title');
    expect(welcome).toContain('Welcome party');
    expect(welcome).toMatch(/Ore \d{1,2}[:.]\d{2}/);
  });

  it('tiene il titolo del giorno quando la sezione che segue ne ha un altro', () => {
    const out = render(structuredClone(madreperla.demo));
    expect(out.find((m) => m.includes('id="giorno-d2"'))).toContain('day-marker__title');
  });
});
