// Formati di data e ora ricavati da un'unica data ISO in content.json.
// La lingua viene da content.meta.lang (Intl), quindi regge anche le altre lingue.

function parts(date, locale, opts, timeZone) {
  return new Intl.DateTimeFormat(locale, { timeZone, ...opts }).formatToParts(date);
}

function pick(p, type) {
  return p.find((x) => x.type === type)?.value ?? '';
}

function capitalize(s, locale) {
  return s ? s.charAt(0).toLocaleUpperCase(locale) + s.slice(1) : s;
}

export function createFormat(locale, timeZone) {
  return {
    /** "Sabato 12 giugno 2027" */
    dateLong(iso) {
      const d = new Date(iso);
      const s = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
      return capitalize(s, locale);
    },
    /** "Sabato 12 giugno" */
    dayMonth(iso) {
      const d = new Date(iso);
      const s = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long', day: 'numeric', month: 'long' }).format(d);
      return capitalize(s, locale);
    },
    /** "Venerdì 11 giugno" senza anno, usato anche per eventi collaterali */
    weekdayDay(iso) {
      return this.dayMonth(iso);
    },
    /** "15 aprile 2027" */
    dayMonthYear(iso) {
      const d = new Date(iso);
      return new Intl.DateTimeFormat(locale, { timeZone, day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    },
    /** "12 · 06 · 2027" (sep configurabile: "12.06.2027") */
    dateNumeric(iso, sep = ' · ') {
      const p = parts(new Date(iso), locale, { day: '2-digit', month: '2-digit', year: 'numeric' }, timeZone);
      return [pick(p, 'day'), pick(p, 'month'), pick(p, 'year')].join(sep);
    },
    /** "16:00" */
    time(iso) {
      const p = parts(new Date(iso), locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, timeZone);
      return `${pick(p, 'hour')}:${pick(p, 'minute')}`;
    },
  };
}

/** Differenza fino all'evento in giorni, ore, minuti e secondi. */
export function countdownParts(targetIso, now = Date.now()) {
  let diff = Math.max(0, Math.floor((new Date(targetIso).getTime() - now) / 1000));
  const days = Math.floor(diff / 86400);
  diff -= days * 86400;
  const hours = Math.floor(diff / 3600);
  diff -= hours * 3600;
  const minutes = Math.floor(diff / 60);
  const seconds = diff - minutes * 60;
  return { days, hours, minutes, seconds, done: new Date(targetIso).getTime() <= now };
}

export const pad2 = (n) => String(n).padStart(2, '0');
