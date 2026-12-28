import { describe, expect, it } from 'vitest';
import { madreperla, resolveLanguage } from '../index.js';
import { createFormat } from '../madreperla/lib/format.js';

describe('date e orari non validi', () => {
  it('il formato restituisce un testo vuoto invece di un errore', () => {
    const f = createFormat('it', 'Europe/Rome');
    for (const fn of ['dateLong', 'dayMonth', 'dayMonthYear', 'dateNumeric', 'time']) expect(f[fn]('2027-02-02T')).toBe('');
    expect(f.time('2027-06-12T16:00:00+02:00')).toBe('16:00');
  });

  it('una cerimonia con un orario a metà si mostra lo stesso', () => {
    const content = structuredClone(madreperla.demo);
    const ceremony = content.sections.find((s) => s.type === 'ceremony');
    ceremony.events[0].start = '2027-06-12T';
    const ctx = madreperla.createContext(resolveLanguage(content, 'it'), madreperla.strings.it);
    const html = madreperla.renderSections(ctx).map((x) => x.markup).join('');
    expect(html).toContain('18:30');
  });
});
