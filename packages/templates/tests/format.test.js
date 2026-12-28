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

import { mapsUrl } from '../madreperla/lib/links.js';

describe('Apri in Maps', () => {
  it('usa il luogo scelto dai suggerimenti, con la ricerca di riserva', () => {
    expect(mapsUrl('Villa Melzi, Bellagio')).toBe('https://www.google.com/maps/search/?api=1&query=Villa%20Melzi%2C%20Bellagio');
    expect(mapsUrl('Villa Melzi', 'ChIJ_abc-123')).toBe('https://www.google.com/maps/search/?api=1&query=Villa%20Melzi&query_place_id=ChIJ_abc-123');
    expect(mapsUrl('Villa', 'x"><script>')).not.toContain('query_place_id');
  });

  it('il placeId arriva nel pulsante della cerimonia', () => {
    const content = structuredClone(madreperla.demo);
    const ceremony = content.sections.find((s) => s.type === 'ceremony');
    ceremony.events[0].placeId = 'ChIJ_test';
    const html = madreperla.renderSections(madreperla.createContext(resolveLanguage(content, 'it'), madreperla.strings.it)).map((x) => x.markup).join('');
    expect(html).toContain('query_place_id=ChIJ_test');
  });
});
