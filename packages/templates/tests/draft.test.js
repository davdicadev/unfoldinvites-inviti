import { describe, expect, it } from 'vitest';
import { createDraft, createValidator, madreperla, moveDay, sectionCatalog, setDayCount, setLanguages, zonedIso } from '../index.js';

const validate = createValidator(madreperla.schema);
const completeOnly = sectionCatalog(madreperla.schema).filter((s) => s.tier === 'complete').map((s) => s.type);
const base = { partner1: 'Sara', partner2: 'Tommaso', mainDate: '2027-09-18', dayCount: 1, languages: ['it'], tier: 'complete' };

describe('fuso orario', () => {
  it('ora legale e ora solare a Roma', () => {
    expect(zonedIso('2027-06-12', '16:00')).toBe('2027-06-12T16:00:00+02:00');
    expect(zonedIso('2027-12-12', '16:00')).toBe('2027-12-12T16:00:00+01:00');
  });
});

describe('nuova bozza', () => {
  it('un giorno, una lingua: valida, con nomi, date e monogramma', () => {
    const c = createDraft(madreperla, base);
    expect(validate(c).errors).toEqual([]);
    expect(c.couple).toEqual({ partner1: 'Sara', partner2: 'Tommaso', monogram: 'S T' });
    expect(c.days).toEqual([{ id: 'd1', date: '2027-09-18', main: true, title: expect.anything() }]);
    expect(c.event.start).toBe('2027-09-18T16:00:00+02:00');
    const ceremony = c.sections.find((s) => s.type === 'ceremony');
    expect(ceremony.events.every((e) => e.start.startsWith('2027-09-18'))).toBe(true);
    expect(c.sections.find((s) => s.type === 'welcome').enabled).toBe(false);
    expect(JSON.stringify(c)).not.toContain('"en"');
  });
  it('tre giorni in due lingue: welcome la sera prima', () => {
    const c = createDraft(madreperla, { ...base, dayCount: 3, languages: ['it', 'en'] });
    expect(validate(c).errors).toEqual([]);
    expect(c.days.map((d) => [d.date, !!d.main])).toEqual([['2027-09-17', false], ['2027-09-18', true], ['2027-09-19', false]]);
    const welcome = c.sections.find((s) => s.type === 'welcome');
    expect(welcome.enabled).not.toBe(false);
    expect(welcome.day).toBe('d1');
    expect(welcome.start.startsWith('2027-09-17T19:30')).toBe(true);
    expect(c.languages).toEqual(['it', 'en']);
  });
  it('Essential: niente sezioni Complete accese, quindi valida', () => {
    const c = createDraft(madreperla, { ...base, tier: 'essential', completeOnly });
    expect(validate(c).errors).toEqual([]);
    expect(c.sections.filter((s) => completeOnly.includes(s.type)).every((s) => s.enabled === false)).toBe(true);
  });
});

describe('giorni e lingue', () => {
  it('spostare il grande giorno sposta anche la cerimonia e il conto alla rovescia', () => {
    const c = moveDay(createDraft(madreperla, base), 'd1', '2027-12-04');
    expect(c.sections.find((s) => s.type === 'ceremony').events[0].start).toMatch(/^2027-12-04T\d\d:\d\d:00\+01:00$/);
    expect(c.event.start.startsWith('2027-12-04')).toBe(true);
  });
  it('da tre giorni a uno: il welcome party si spegne ma non si perde', () => {
    const c3 = createDraft(madreperla, { ...base, dayCount: 3 });
    const c1 = setDayCount(c3, 1);
    expect(c1.days).toHaveLength(1);
    const w = c1.sections.find((s) => s.type === 'welcome');
    expect(w.enabled).toBe(false);
    expect(w.day).toBeUndefined();
    expect(w.venue).toBeTruthy();
    expect(validate(c1).errors).toEqual([]);
  });
  it('togliere una lingua lascia i testi nella principale', () => {
    const c2 = createDraft(madreperla, { ...base, languages: ['it', 'en'] });
    const c1 = setLanguages(c2, ['it']);
    expect(typeof c1.sections[0].intro).toBe('string');
    expect(c1.sections[0].intro).toBe('Insieme alle loro famiglie');
    expect(validate(c1).errors).toEqual([]);
  });
});

describe('testi con i nomi', () => {
  it('nessun nome della coppia di esempio nella bozza', () => {
    const c = createDraft(madreperla, { ...base, languages: ['it', 'en'] });
    expect(JSON.stringify(c)).not.toMatch(/\bGiulia\b|\bMarco\b/);
    expect(c.event.calendarTitle).toEqual({ it: 'Matrimonio di Sara e Tommaso', en: "Sara & Tommaso's wedding" });
  });
});

describe('bozza pronta da pubblicare', () => {
  it('una bozza nuova non ha informazioni mancanti', () => {
    for (const tier of ['essential', 'complete']) {
      const c = createDraft(madreperla, { ...base, tier, completeOnly, languages: tier === 'complete' ? ['it', 'en'] : ['it'] });
      expect(validate(c)).toEqual({ errors: [], missing: [] });
    }
  });
});
