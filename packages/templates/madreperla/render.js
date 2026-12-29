// Composizione della pagina a partire dai contenuti dell'invito.
// Funzione pura: restituisce l'HTML dell'invito senza toccare il DOM, così la
// stessa logica gira sul server (anteprima, pubblicazione) e nel browser
// (dove serve solo a ritrovare le sezioni da animare).

import { html, toString } from './lib/html.js';
import { registry } from './sections/index.js';

/**
 * @param {object} ctx contesto creato da createContext (contenuti già nella lingua giusta)
 * @param {{ sectionTiers?: Record<string, string> }} [opts]
 *   sectionTiers: livello minimo di ogni sezione (dallo schema). Con un invito
 *   Essential le sezioni "complete" non vengono mostrate.
 */
export function renderSections(ctx, opts = {}) {
  const counts = {};
  const tier = ctx.content.tier || 'complete';
  const tiers = opts.sectionTiers || {};
  const days = Array.isArray(ctx.content.days) ? ctx.content.days : [];
  let lastDay = null;
  let shownDay = null;
  const out = [];
  const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

  for (const s of ctx.content.sections || []) {
    if (!s || s.enabled === false || !registry[s.type]) continue;
    if (tier === 'essential' && tiers[s.type] === 'complete') continue;

    // Separatore del giorno: compare quando una sezione legata a un giorno
    // segue sezioni di un altro giorno. Le sezioni generali non lo interrompono.
    if (s.day && (days.length > 1 || ctx.content.onlyDays) && s.day !== lastDay) {
      const index = days.findIndex((d) => d.id === s.day);
      const day = days[index];
      if (day) {
        // Se la prima sezione del giorno ha lo stesso titolo (es. Welcome party), il titolo resta solo nella sezione
        const title = same(day.title, s.title) ? '' : day.title;
        out.push({ id: `giorno-${day.id}`, section: null, mod: null, markup: toString(dayMarker({ ...day, title }, index, days.length, ctx)) });
        lastDay = s.day;
        shownDay = day;
      }
    }

    const mod = registry[s.type];
    counts[s.type] = (counts[s.type] || 0) + 1;
    const id = s.id || (counts[s.type] > 1 ? `${s.type}-${counts[s.type]}` : s.type);
    const m = mod.meta || {};
    const classes = [
      'sec',
      `sec--${s.type}`,
      m.tone === 'dark' ? 'tone-dark' : 'tone-light',
      m.glow === 'rose' ? 'glow-rose' : '',
      m.fullscreen ? 'sec--full' : '',
    ].filter(Boolean).join(' ');
    let inner;
    try {
      // dayShown: la data del giorno è già scritta nel separatore sopra la sezione
      const dayShown = Boolean(shownDay && s.day === shownDay.id);
      inner = mod.render(s, ctx, { dayShown, dayDate: dayShown ? shownDay.date : null });
    } catch (err) {
      // Una sezione con dati incompleti non deve rompere l'invito.
      if (typeof console !== 'undefined') console.error(`[sezione ${s.type}]`, err);
      continue;
    }
    if (!inner || !toString(inner).trim()) continue;
    out.push({ id, section: s, mod, markup: toString(html`<section id="${id}" class="${classes}" data-section="${s.type}" data-tone="${m.tone || 'light'}">${inner}</section>`) });
  }
  return out;
}

function dayMarker(day, index, total, ctx) {
  const date = ctx.fmt.dayMonth(`${day.date}T12:00:00`);
  return html`<div class="day-marker" id="giorno-${day.id}" data-day="${day.id}">
    ${total > 1 ? html`<p class="lbl" data-reveal>${ctx.t('day.label', { n: index + 1, total })}</p>` : ''}
    <p class="day-marker__date" data-reveal>${date}</p>
    ${day.title ? html`<h2 class="title-script day-marker__title" data-reveal>${day.title}</h2>` : ''}
  </div>`;
}
