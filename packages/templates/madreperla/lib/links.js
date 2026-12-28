// Link a Maps e file di calendario (.ics) generati nel browser:
// nessun servizio esterno, nessun dato inviato.

/**
 * Link di ricerca su Google Maps (Maps URLs, gratuito e senza chiave). Con il placeId del
 * luogo scelto dai suggerimenti, Maps apre esattamente quel luogo; la query resta di riserva.
 */
export function mapsUrl(query, placeId) {
  const id = typeof placeId === 'string' && /^[A-Za-z0-9_-]{1,400}$/.test(placeId) ? `&query_place_id=${placeId}` : '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}${id}`;
}

function icsDate(d) {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function icsEscape(s) {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
}

/**
 * Costruisce un evento .ics.
 * @param {{title:string, start:string, durationMinutes?:number, location?:string, description?:string, uid?:string}} ev
 */
export function buildIcs(ev) {
  const start = new Date(ev.start);
  const end = new Date(start.getTime() + (ev.durationMinutes ?? 120) * 60000);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Unfold//Invito//IT',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${ev.uid ?? `${icsDate(start)}@unfoldinvites.com`}`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEscape(ev.title)}`,
    ev.location ? `LOCATION:${icsEscape(ev.location)}` : '',
    ev.description ? `DESCRIPTION:${icsEscape(ev.description)}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);
  return lines.join('\r\n');
}

export function downloadIcs(ev, filename = 'evento.ics') {
  const blob = new Blob([buildIcs(ev)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Attiva i bottoni [data-ics] presenti in root. Il payload è un JSON nel data attribute. */
export function bindCalendarButtons(root) {
  root.querySelectorAll('[data-ics]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ev = JSON.parse(btn.dataset.ics);
      downloadIcs(ev, ev.filename || 'evento.ics');
    });
  });
}
