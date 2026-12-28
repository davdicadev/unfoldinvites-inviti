// Operazioni sui contenuti di una bozza, uguali per tutti i template:
// creazione dai contenuti di esempio, giorni di festa, lingue, campi derivati.
// Funzioni pure: ricevono contenuti e restituiscono una copia modificata.

import { isLocalizedValue, LOCALES } from './l10n.js';

const DAY_IDS = ['d1', 'd2', 'd3'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Scostamento del fuso (es. "+02:00") in quella data, con l'ora legale giusta. */
export function tzOffset(date, time, timeZone) {
  const probe = new Date(`${date}T${time}:00Z`);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(probe);
  const get = (t) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  const minutes = Math.round((asUtc - probe.getTime()) / 60000);
  const sign = minutes >= 0 ? '+' : '-';
  const abs = Math.abs(minutes);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

/** "2027-06-12" + "16:00" → "2027-06-12T16:00:00+02:00" nel fuso dell'invito. */
export function zonedIso(date, time, timeZone = 'Europe/Rome') {
  return `${date}T${time}:00${tzOffset(date, time, timeZone)}`;
}

export function addDays(date, n) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const isIsoDateTime = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v);
const timeOf = (iso) => iso.slice(11, 16);

/** Cambia la data in ogni data-ora dentro un valore (sezioni di un giorno). */
function retimeDates(value, date, timeZone) {
  if (Array.isArray(value)) return value.map((v) => retimeDates(v, date, timeZone));
  if (value && typeof value === 'object' && !isLocalizedValue(value)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = retimeDates(v, date, timeZone);
    return out;
  }
  return isIsoDateTime(value) ? zonedIso(date, timeOf(value), timeZone) : value;
}

/** Sposta un giorno di festa: anche le sezioni di quel giorno seguono la nuova data. */
export function moveDay(content, dayId, date) {
  if (!DATE.test(date)) return content;
  const tz = content.meta?.timeZone ?? 'Europe/Rome';
  const next = structuredClone(content);
  next.days = (next.days ?? []).map((d) => (d.id === dayId ? { ...d, date } : d));
  next.sections = (next.sections ?? []).map((s) => (s.day === dayId ? retimeDates(s, date, tz) : s));
  return syncDerived(next);
}

/** Il grande giorno: quello indicato, altrimenti il primo. */
export function mainDay(content) {
  const days = content.days ?? [];
  return days.find((d) => d.main) ?? days[0] ?? null;
}

/**
 * Imposta il numero di giorni (1-3) attorno al grande giorno.
 * 2 giorni: la sera prima + il grande giorno. 3 giorni: sera prima, grande giorno, giorno dopo.
 * Le sezioni legate a un giorno tolto vengono spente, non cancellate.
 */
export function setDayCount(content, count, labels = {}) {
  const n = Math.min(3, Math.max(1, count));
  const main = mainDay(content);
  if (!main?.date) return content;
  const plan = n === 1 ? [0] : n === 2 ? [-1, 0] : [-1, 0, 1];
  const existing = content.days ?? [];
  const days = plan.map((offset, i) => {
    const date = addDays(main.date, offset);
    const old = existing.find((d) => d.date === date);
    const day = { id: DAY_IDS[i], date, main: offset === 0 };
    const title = old?.title ?? (offset === 0 ? labels.main : offset < 0 ? labels.before : labels.after);
    if (title) day.title = title;
    return day;
  });
  // Le sezioni seguono il giorno per data, non per identificativo.
  const idByDate = Object.fromEntries(days.map((d) => [d.date, d.id]));
  const oldDate = Object.fromEntries(existing.map((d) => [d.id, d.date]));
  const next = structuredClone(content);
  next.days = days;
  next.sections = (next.sections ?? []).map((s) => {
    if (!s.day) return s;
    const id = idByDate[oldDate[s.day]];
    return id ? { ...s, day: id } : { ...s, day: undefined, enabled: false };
  });
  for (const s of next.sections) if (s.day === undefined) delete s.day;
  return syncDerived(next);
}

/** Tiene nei testi solo le lingue dell'invito; con una lingua sola i testi tornano stringhe. */
export function setLanguages(content, languages) {
  const langs = [...new Set(languages)].filter((l) => LOCALES.includes(l));
  if (!langs.length) return content;
  const primary = langs[0];
  const walk = (v) => {
    if (Array.isArray(v)) return v.map(walk);
    if (isLocalizedValue(v)) {
      const kept = Object.fromEntries(langs.filter((l) => v[l] != null).map((l) => [l, v[l]]));
      if (langs.length === 1) return kept[primary] ?? Object.values(v)[0] ?? '';
      if (!Object.keys(kept).length) return Object.values(v)[0] ?? '';
      return kept;
    }
    if (v && typeof v === 'object') {
      const out = {};
      for (const [k, x] of Object.entries(v)) out[k] = walk(x);
      return out;
    }
    return v;
  };
  const next = walk({ ...content, languages: undefined });
  next.languages = langs;
  return next;
}

/** Iniziali per il sigillo: "Giulia", "Marco" → "G M". */
export function initials(p1, p2) {
  return [p1, p2].map((n) => (n ?? '').trim().charAt(0).toLocaleUpperCase('it')).filter(Boolean).join(' ');
}

/** Campi ricavati dagli altri: monogramma, data dell'evento, titolo dell'anteprima. */
export function syncDerived(content) {
  const next = structuredClone(content);
  const p1 = next.couple?.partner1?.trim() ?? '';
  const p2 = next.couple?.partner2?.trim() ?? '';
  if (next.couple && !next.couple.monogram) next.couple.monogram = initials(p1, p2);
  const main = mainDay(next);
  if (main?.date) {
    const tz = next.meta?.timeZone ?? 'Europe/Rome';
    const ceremony = next.sections?.find((s) => s.type === 'ceremony' && s.enabled !== false);
    const first = ceremony?.events?.map((e) => e.start).filter(isIsoDateTime).sort()[0];
    const time = first && first.startsWith(main.date) ? timeOf(first) : (next.event?.start ? timeOf(next.event.start) : '16:00');
    next.event = { ...(next.event ?? {}), start: zonedIso(main.date, time, tz) };
  }
  return next;
}

/**
 * Nuova bozza a partire dai contenuti di esempio del template.
 * @param {{ demo: object }} template
 * @param {{ partner1: string, partner2: string, mainDate: string, dayCount: number,
 *           languages: string[], tier?: 'essential'|'complete', labels?: object }} input
 */
export function createDraft(template, input) {
  let c = structuredClone(template.demo);
  // Il Save the Date non ha livelli: niente tier nei contenuti.
  if (input.tier) c.tier = input.tier;
  else delete c.tier;
  c.couple = { partner1: input.partner1.trim(), partner2: input.partner2.trim(), monogram: initials(input.partner1, input.partner2) };
  delete c.meta?.title;

  // Le date d'esempio vengono spostate sul grande giorno scelto.
  const demoMain = mainDay(c);
  const shift = Math.round((Date.parse(`${input.mainDate}T12:00:00Z`) - Date.parse(`${demoMain.date}T12:00:00Z`)) / 86400000);
  for (const d of c.days) c = moveDay(c, d.id, addDays(d.date, shift));
  // Anche la scadenza delle risposte; se cade nel passato la sceglieranno gli sposi.
  if (c.rsvp?.deadline) {
    c.rsvp.deadline = addDays(c.rsvp.deadline, shift);
    if (c.rsvp.deadline < new Date().toISOString().slice(0, 10)) delete c.rsvp.deadline;
  }
  c = setDayCount(c, input.dayCount, input.labels);

  // Il giorno prima (welcome party) esiste solo se la festa dura più di un giorno.
  const hasBefore = c.days.some((d) => d.date < input.mainDate);
  c.sections = c.sections.map((s) => (s.type === 'welcome' ? { ...s, enabled: hasBefore && s.enabled !== false } : s));
  const before = c.days.find((d) => d.date < input.mainDate);
  if (before) c.sections = c.sections.map((s) => (s.type === 'welcome' ? { ...s, day: before.id } : s));

  // Con Essential le sezioni Complete partono spente.
  if (input.tier === 'essential' && input.completeOnly) {
    c.sections = c.sections.map((s) => (input.completeOnly.includes(s.type) ? { ...s, enabled: false } : s));
  }
  c = setLanguages(c, input.languages);

  // Testi d'esempio che contengono i nomi della coppia demo: si riscrivono con i nomi veri.
  const p1 = c.couple.partner1;
  const p2 = c.couple.partner2;
  const byLang = { it: `Matrimonio di ${p1} e ${p2}`, en: `${p1} & ${p2}'s wedding` };
  const langs = c.languages;
  c.event = { ...c.event, calendarTitle: langs.length === 1 ? (byLang[langs[0]] ?? byLang.it) : Object.fromEntries(langs.map((l) => [l, byLang[l] ?? byLang.it])) };
  c.sections = c.sections.map((s) => (s.type === 'gifts' && s.ibanHolder ? { ...s, ibanHolder: `${p1} e ${p2}` } : s));
  if (c.meta) delete c.meta.description;
  return syncDerived(c);
}
