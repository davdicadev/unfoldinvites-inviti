// Icone a scelta per le voci di "Viaggio e alloggi" (osservazioni del 27/12/2026: 20 icone,
// con l'anteprima nell'editor). Letto, luogo, calendario e stella ogni template li disegna a
// modo suo nel proprio sprite, come il decoro di chi non vuole un'icona ("none"); le altre sono condivise (24×24, solo tratto: colore e spessore li decide
// la funzione icon() del template).

/** L'ordine è quello del menu dell'editor. */
export const TRAVEL_ICONS = [
  'bed', 'car', 'plane', 'train', 'bus', 'boat', 'parking', 'walk', 'pin', 'house',
  'calendar', 'clock', 'phone', 'food', 'glass', 'sun', 'umbrella', 'star', 'heart', 'accessible',
  'none',
];

const SHARED = {
  plane: '<path d="M12 2.5c1 0 1.5 1 1.5 2.5v4.5l7 4v2l-7-2v4l2 1.5V20l-3.5-1-3.5 1v-1.5l2-1.5v-4l-7 2v-2l7-4V5c0-1.5.5-2.5 1.5-2.5z"/>',
  train: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 10h12M12 3v7M9 21l1.5-4M15 21l-1.5-4"/><circle cx="9.5" cy="13.5" r=".6"/><circle cx="14.5" cy="13.5" r=".6"/>',
  bus: '<rect x="3.5" y="4" width="17" height="13" rx="2"/><path d="M3.5 11h17M9 4v7M15 4v7"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/>',
  boat: '<path d="M2.5 13.5h19l-2.2 4.7H5.2z"/><path d="M5 13.5V10h11.5l2 3.5M7.5 10V6.8h6.8V10M10 6.8V4h2.4v2.8M8 11.8h.01M11 11.8h.01M14 11.8h.01"/><path d="M3 20.8c1.5.8 3 .8 4.5 0s3-.8 4.5 0 3 .8 4.5 0 3-.8 4.5 0"/>',
  car: '<path d="M4.8 16.7H3.5a1 1 0 0 1-1-1v-2.4a2 2 0 0 1 1.6-2l2.1-.4 2.4-3.4a2 2 0 0 1 1.6-.8h3.9a2 2 0 0 1 1.6.8l2.6 3.3 1.8.5a1.9 1.9 0 0 1 1.4 1.9v2.5a1 1 0 0 1-1 1h-1.3M9.2 16.7h5.6M6.2 10.9h12.1M12 6.7v4.2"/><circle cx="7" cy="16.9" r="2.1"/><circle cx="17" cy="16.9" r="2.1"/>',
  parking: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M10 17V7h3a3 3 0 0 1 0 6h-3"/>',
  walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="M9 21l2.5-6.5L14 17v4M11.5 14.5l1.5-6-3.5 1.5L8 13M13 8.5l2 3 3 .5"/>',
  house: '<path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  phone: '<path d="M6.5 3.5h3l1.5 4-2 1.5a10 10 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
  food: '<path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3"/><path d="M17 21V3c-2 1-3.5 3.5-3.5 7s1.5 4 3.5 4"/>',
  glass: '<path d="M5.5 3h5l-.5 6a2 2 0 0 1-4 0z"/><path d="M8 11v8M5.5 19h5"/><path d="M13.5 3h5l-.5 6a2 2 0 0 1-4 0z"/><path d="M16 11v8M13.5 19h5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  umbrella: '<path d="M3 12.5a9 9 0 0 1 18 0z"/><path d="M12 3v.5M12 12.5v6a2 2 0 0 1-4 0"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.5 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  accessible: '<circle cx="11" cy="4.5" r="1.7"/><path d="M11 7.5V13h5l2 5.5M11 10h4.5"/><path d="M8 10.5a5.5 5.5 0 1 0 7.2 7.2"/>',
};

/** I simboli condivisi, da mettere nello sprite di ogni template. */
export const SHARED_ICON_SYMBOLS = Object.entries(SHARED)
  .map(([id, body]) => `<symbol id="i-${id}" viewBox="0 0 24 24">${body}</symbol>`)
  .join('\n  ');

/** L'icona da usare: quelle sconosciute diventano la stella. */
export const travelIcon = (name) => (TRAVEL_ICONS.includes(name) ? name : 'star');

/**
 * Anteprima per l'editor: lo stesso disegno dell'invito (simbolo dello sprite del template,
 * spessore del tratto del template) come SVG autonomo, senza <use> né attributi style.
 */
export function iconPreviews(sprite, strokeWidth) {
  const out = {};
  for (const id of TRAVEL_ICONS) {
    const m = new RegExp(`<symbol id="i-${id}" viewBox="([^"]+)">([\\s\\S]*?)</symbol>`).exec(sprite);
    if (!m) continue;
    out[id] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${m[1]}" width="24" height="24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${m[2]}</svg>`;
  }
  return out;
}
