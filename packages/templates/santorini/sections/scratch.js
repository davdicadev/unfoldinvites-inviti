// Gratta e scopri: una maiolica blu rotonda nasconde la data.
// Il gesto su canvas è in effects/scratch.js; qui c'è la struttura, lo stato svelato
// e il link accessibile "Mostra subito la data", sempre visibile.
import { html, raw } from '../../madreperla/lib/html.js';
import { bindCalendarButtons } from '../../madreperla/lib/links.js';
import { petals, TILE } from '../lib/ornaments.js';

export const meta = {};

/** La maiolica in SVG (senza script o con movimento ridotto). */
function tileSvg() {
  const s = TILE.size;
  return raw(`<svg class="scr__tiles" viewBox="0 0 290 290" aria-hidden="true" focusable="false">
<defs><pattern id="scr-tile" width="${s}" height="${s}" patternUnits="userSpaceOnUse" x="-0" y="-0">
<rect width="${s}" height="${s}" fill="${TILE.ground}"/>
<path d="${TILE.star}" fill="${TILE.light}"/><path d="${TILE.corners}" fill="${TILE.light}"/>
<circle cx="29" cy="29" r="6" fill="${TILE.ground}"/><path d="${TILE.ticks}" stroke="${TILE.ground}" stroke-width="2"/>
</pattern></defs>
<circle cx="145" cy="145" r="145" fill="url(#scr-tile)"/>
<circle cx="145" cy="145" r="138" fill="none" stroke="${TILE.light}" stroke-width="2" stroke-opacity=".7"/>
</svg>`);
}

export function weekday(iso, ctx) {
  return new Intl.DateTimeFormat(ctx.locale, { weekday: 'long', timeZone: ctx.content.meta?.timeZone || 'Europe/Rome' }).format(new Date(iso));
}

export function render(s, ctx) {
  const { couple, event } = ctx.content;
  const date = ctx.fmt.dayMonthYear(event.start);
  const ics = JSON.stringify({
    title: `${couple.partner1} e ${couple.partner2}`,
    start: event.start,
    durationMinutes: 480,
    location: event.place,
    filename: 'matrimonio.ics',
  });
  return html`<header class="sec-head">
      <p class="lbl">${s.eyebrow}</p>
      <h2 class="title scr__title">${s.title}</h2>
      ${s.lead ? html`<p class="phrase scr__lead">${s.lead}</p>` : ''}
    </header>
    <div class="scr" data-state="covered">
      <div class="scr__card" role="img" aria-label="${ctx.t('scratch.areaCovered')}"
        data-label-half="${ctx.t('scratch.areaHalf')}"
        data-label-done="${ctx.t('scratch.areaRevealed', { date: ctx.fmt.dateLong(event.start), place: event.place })}">
        <div class="scr__msg" aria-hidden="true">
          <p class="lbl scr__weekday">${weekday(event.start, ctx)}</p>
          <p class="scr__date">${date}</p>
          <p class="scr__place">${event.place}</p>
        </div>
        <div class="scr__cover" aria-hidden="true">${tileSvg()}</div>
      </div>
      ${petals()}
    </div>
    <p class="scr__hint" aria-live="polite">${s.hint}</p>
    <div class="scr__progress" hidden><span class="scr__bar"></span></div>
    <p class="scr__auto">${ctx.t('scratch.auto')}</p>
    <div class="scr__actions">
      <button type="button" class="scr__reveal" data-scratch-reveal>${ctx.t('scratch.reveal')}</button>
      <button type="button" class="btn btn--solid scr__cta" data-ics="${ics}" hidden>${s.cta}</button>
    </div>`;
}

/** Porta la sezione allo stato "svelato" (usato anche dall'effetto canvas). */
export function revealScratch(el, s) {
  const box = el.querySelector('.scr');
  if (!box || box.dataset.state === 'revealed') return null;
  box.dataset.state = 'revealed';
  const card = el.querySelector('.scr__card');
  card.setAttribute('aria-label', card.dataset.labelDone);
  if (s.message) el.querySelector('.scr__title').textContent = s.message;
  const lead = el.querySelector('.scr__lead');
  if (lead && s.hintDone) lead.textContent = s.hintDone;
  el.querySelector('.scr__hint').hidden = true;
  el.querySelector('.scr__progress').hidden = true;
  el.querySelector('.scr__auto').hidden = true;
  el.querySelector('[data-scratch-reveal]').hidden = true;
  const cta = el.querySelector('.scr__cta');
  cta.hidden = false;
  return cta;
}

export function enhance(el, s, ctx) {
  bindCalendarButtons(el);
  const reveal = () => revealScratch(el, s);
  if (ctx.effects?.scratch) {
    ctx.effects.scratch(el, s, ctx, reveal);
    return;
  }
  el.querySelector('[data-scratch-reveal]').addEventListener('click', () => {
    reveal()?.focus({ preventScroll: true });
  });
}
