// Composizione della pagina Zagara a partire dai contenuti dell'invito.
// Funzione pura (gira sul server e nel browser), stessa logica di Madreperla:
// ogni sezione ha in testa la fascia di maioliche, salvo copertina e chiusura.
// Save the Date e Pop-Up usano lo stesso codice con alcune sezioni proprie (registryStd).

import { html, toString } from '../madreperla/lib/html.js';
import { band } from './lib/ornaments.js';
import { registry, registryStd } from './sections/index.js';

/**
 * @param {Record<string, any>} reg registro delle sezioni
 * @returns {(ctx: object, opts?: { sectionTiers?: Record<string, string> }) => { id: string, section: any, mod: any, markup: string }[]}
 */
export function createRenderSections(reg) {
  return function renderSections(ctx, opts = {}) {
    const counts = {};
    const tier = ctx.content.tier || 'complete';
    const tiers = opts.sectionTiers || {};
    const days = Array.isArray(ctx.content.days) ? ctx.content.days : [];
    let lastDay = null;
    let shownDay = null;
    const out = [];
    const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

    for (const s of ctx.content.sections || []) {
      if (!s || s.enabled === false || !reg[s.type]) continue;
      if (tier === 'essential' && tiers[s.type] === 'complete') continue;

      // Separatore del giorno: quando una sezione legata a un giorno segue sezioni di un altro giorno.
      if (s.day && (days.length > 1 || ctx.content.onlyDays) && s.day !== lastDay) {
        const index = days.findIndex((d) => d.id === s.day);
        const day = days[index];
        if (day) {
          const title = same(day.title, s.title) ? '' : day.title;
          out.push({ id: `giorno-${day.id}`, section: null, mod: null, markup: toString(dayMarker({ ...day, title }, index, days.length, ctx)) });
          lastDay = s.day;
          shownDay = day;
        }
      }

      const mod = reg[s.type];
      counts[s.type] = (counts[s.type] || 0) + 1;
      const id = s.id || (counts[s.type] > 1 ? `${s.type}-${counts[s.type]}` : s.type);
      const m = mod.meta || {};
      let inner;
      try {
        const dayShown = Boolean(shownDay && s.day === shownDay.id);
        inner = mod.render(s, ctx, { dayShown, dayDate: dayShown ? shownDay.date : null });
      } catch (err) {
        if (typeof console !== 'undefined') console.error(`[sezione ${s.type}]`, err);
        continue;
      }
      if (!inner || !toString(inner).trim()) continue;
      const classes = ['sec', `sec--${s.type}`, m.tone === 'dark' ? 'tone-dark' : 'tone-light', m.fullscreen ? 'sec--full' : ''].filter(Boolean).join(' ');
      const head = m.band === false ? '' : band(m.tone === 'dark' ? 'band--dark' : '');
      out.push({ id, section: s, mod, markup: toString(html`<section id="${id}" class="${classes}" data-section="${s.type}">${head}<div class="sec__in">${inner}</div></section>`) });
    }
    return out;
  };
}

function dayMarker(day, index, total, ctx) {
  const date = ctx.fmt.dayMonth(`${day.date}T12:00:00`);
  return html`<div class="day-marker" id="giorno-${day.id}" data-day="${day.id}">
    <div class="day-marker__frame">
      ${total > 1 ? html`<p class="lbl">${ctx.t('day.label', { n: index + 1, total })}</p>` : ''}
      <p class="day-marker__date">${date}</p>
      ${day.title ? html`<p class="day-marker__title">${day.title}</p>` : ''}
    </div>
  </div>`;
}

export const renderSections = createRenderSections(registry);
export const renderSectionsStd = createRenderSections(registryStd);
