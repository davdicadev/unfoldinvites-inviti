// Gratta e scopri: arco con la patina perla sopra il messaggio.
// Il gesto su canvas arriva in effects/scratch.js; qui c'è la struttura,
// lo stato e il bottone accessibile "Scopri la sorpresa".
import { html } from '../lib/html.js';
import { icon } from '../lib/ornaments.js';

export const meta = { tone: 'light', glow: 'rose' };

const SPARKLES = [
  [40, 120], [240, 100], [250, 300], [30, 290], [140, 320],
];

export function render(s, ctx) {
  const { couple, event } = ctx.content;
  const date = ctx.fmt.dateNumeric(event.start, '.');
  return html`
    <header class="sec-head">
      <p class="lbl" data-reveal>${s.eyebrow}</p>
      <h2 class="title-script" data-reveal>${s.title}</h2>
      <p class="phrase scratch__hint" data-reveal aria-live="polite">${s.hint}</p>
    </header>
    <div class="scratch" data-reveal data-state="covered">
      <div class="scratch__card" role="img" aria-label="${ctx.t('scratch.areaCovered')}"
        data-label-half="${ctx.t('scratch.areaHalf')}"
        data-label-done="${ctx.t('scratch.areaRevealed', { message: s.message, date })}">
        <div class="scratch__message" aria-hidden="true">
          <p class="scratch__kicker">${couple.partner1} &amp; ${couple.partner2}</p>
          <p class="scratch__title">${s.message}</p>
          <p class="scratch__date">${date}</p>
          ${SPARKLES.map(([x, y], i) => html`<svg class="scratch__sparkle" style="--x:${x}px;--y:${y}px;--i:${i}" width="24" height="24" aria-hidden="true" focusable="false"><use href="#o-sparkle" fill="#FFFFFF" stroke="#C9B89F" stroke-width="0.8"/></svg>`)}
        </div>
        <div class="scratch__patina" aria-hidden="true">
          <svg class="scratch__flower" width="44" height="44" viewBox="-22 -22 44 44" focusable="false"><g fill="#E9DCC6" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="1"><ellipse cx="0" cy="-12" rx="9" ry="12"/><ellipse cx="0" cy="-12" rx="9" ry="12" transform="rotate(72)"/><ellipse cx="0" cy="-12" rx="9" ry="12" transform="rotate(144)"/><ellipse cx="0" cy="-12" rx="9" ry="12" transform="rotate(216)"/><ellipse cx="0" cy="-12" rx="9" ry="12" transform="rotate(288)"/><circle r="5" fill="#D2BA94"/></g></svg>
          <p class="scratch__here">${ctx.t('scratch.here')}</p>
          ${icon('hand', 24, { strokeWidth: 1.3, cls: 'scratch__hand' })}
        </div>
      </div>
    </div>
    <div class="scratch__progress" hidden><span class="scratch__bar"></span></div>
    <div class="scratch__actions">
      <button type="button" class="scratch__reveal" data-scratch-reveal>${ctx.t('scratch.reveal')}</button>
      <a class="btn btn--solid scratch__cta" href="#rsvp" hidden>${s.cta}</a>
    </div>`;
}

/** Porta la sezione allo stato "svelato" (usato anche dall'effetto canvas). */
export function revealScratch(el, s) {
  const box = el.querySelector('.scratch');
  if (!box || box.dataset.state === 'revealed') return;
  box.dataset.state = 'revealed';
  const card = el.querySelector('.scratch__card');
  card.setAttribute('aria-label', card.dataset.labelDone);
  el.querySelector('.scratch__hint').textContent = s.hintDone;
  el.querySelector('.scratch__progress').hidden = true;
  el.querySelector('[data-scratch-reveal]').hidden = true;
  const cta = el.querySelector('.scratch__cta');
  // Senza il modulo di risposta (sezione spenta, versione offline) il pulsante non porterebbe da nessuna parte.
  cta.hidden = !document.querySelector('[data-section="rsvp"]');
  return cta;
}

export function enhance(el, s, ctx) {
  const reveal = () => revealScratch(el, s);
  if (ctx.effects?.scratch) {
    ctx.effects.scratch(el, s, ctx, reveal);
    return;
  }
  el.querySelector('[data-scratch-reveal]').addEventListener('click', () => {
    reveal()?.focus({ preventScroll: true });
  });
}
