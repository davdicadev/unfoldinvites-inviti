// Composizione della pagina Santorini a partire dai contenuti dell'invito.
// Funzione pura (gira sul server e nel browser): stessa logica di Madreperla,
// con le sezioni e il separatore dei giorni di Santorini.

import { html, toString } from '../madreperla/lib/html.js';
import { ornament } from './lib/ornaments.js';
import { registry } from './sections/index.js';

/**
 * @param {object} ctx contesto creato da createContext
 * @param {{ sectionTiers?: Record<string, string> }} [opts]
 */
export function renderSections(ctx, opts = {}) {
  const counts = {};
  const tier = ctx.content.tier || 'complete';
  const tiers = opts.sectionTiers || {};
  const days = Array.isArray(ctx.content.days) ? ctx.content.days : [];
  let lastDay = null;
  let tone = 1;
  const out = [];

  for (const s of ctx.content.sections || []) {
    if (!s || s.enabled === false || !registry[s.type]) continue;
    if (tier === 'essential' && tiers[s.type] === 'complete') continue;

    if (s.day && (days.length > 1 || ctx.content.onlyDays) && s.day !== lastDay) {
      const index = days.findIndex((d) => d.id === s.day);
      const day = days[index];
      if (day) {
        out.push({ id: `giorno-${day.id}`, section: null, mod: null, markup: toString(dayMarker(day, index, days.length, ctx)) });
        lastDay = s.day;
      }
    }

    const mod = registry[s.type];
    counts[s.type] = (counts[s.type] || 0) + 1;
    const id = s.id || (counts[s.type] > 1 ? `${s.type}-${counts[s.type]}` : s.type);
    const m = mod.meta || {};
    let inner;
    try {
      inner = mod.render(s, ctx);
    } catch (err) {
      if (typeof console !== 'undefined') console.error(`[sezione ${s.type}]`, err);
      continue;
    }
    if (!inner || !toString(inner).trim()) continue;
    // Sezioni alternate Calce / Sabbia, nell'ordine scelto dalla coppia.
    // Copertina e chiusura restano su Calce; l'alternanza parte dopo la copertina.
    const fixed = m.surface;
    const surface = fixed ?? (tone % 2 ? 'sand' : 'lime');
    if (!fixed) tone += 1;
    const classes = ['sec', `sec--${s.type}`, `surface-${surface}`, m.fullscreen ? 'sec--full' : ''].filter(Boolean).join(' ');
    out.push({ id, section: s, mod, markup: toString(html`<section id="${id}" class="${classes}" data-section="${s.type}">${inner}</section>`) });
  }
  return out;
}

function dayMarker(day, index, total, ctx) {
  const date = ctx.fmt.dayMonth(`${day.date}T12:00:00`);
  return html`<div class="day-marker tone-dark" id="giorno-${day.id}" data-day="${day.id}">
    ${ornament('sole', 90, 50, 'day-marker__sun')}
    ${total > 1 ? html`<p class="lbl day-marker__n">${ctx.t('day.label', { n: index + 1, total })}</p>` : ''}
    <p class="day-marker__date">${date}</p>
    ${day.title ? html`<p class="day-marker__title">${day.title}</p>` : ''}
  </div>`;
}
