// Composizione della pagina a partire da content.json.
// Funzione pura: restituisce l'HTML dell'invito senza toccare il DOM,
// così la stessa logica potrà girare a build time o in un Worker.

import { html, toString } from './lib/html.js';
import { registry } from './sections/index.js';

export function renderSections(ctx) {
  const counts = {};
  return ctx.content.sections
    .filter((s) => s && s.enabled !== false && registry[s.type])
    .map((s) => {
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
      const inner = mod.render(s, ctx);
      if (!inner || !toString(inner).trim()) return null;
      return { id, section: s, mod, markup: toString(html`<section id="${id}" class="${classes}" data-section="${s.type}" data-tone="${m.tone || 'light'}">${inner}</section>`) };
    })
    .filter(Boolean);
}
