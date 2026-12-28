// Gratta e scopri: tre dischi di maiolica (giorno, mese, anno) coperti da una pellicola dorata
// di limoni. Il gesto su canvas è in effects/scratch.js; qui c'è la struttura, lo stato svelato
// e il bottone accessibile "Mostra senza grattare", sempre presente.
import { html } from '../../madreperla/lib/html.js';
import { bindCalendarButtons } from '../../madreperla/lib/links.js';
import { icon } from '../lib/ornaments.js';
import { head, icsData } from './common.js';

export const meta = {};

/** Giorno, mese (2 cifre) e anno del grande giorno nel fuso dell'evento. */
export function dateParts(iso, ctx) {
  const tz = ctx.content.meta?.timeZone || 'Europe/Rome';
  if (Number.isNaN(new Date(iso).getTime())) return ['', '', ''];
  const parts = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: tz }).formatToParts(new Date(iso));
  const get = (t) => parts.find((p) => p.type === t)?.value ?? '';
  return [get('day'), get('month'), get('year')];
}

export function render(s, ctx) {
  const { couple, event } = ctx.content;
  const [d, m, y] = dateParts(event.start, ctx);
  const units = [[d, 'scratch.day'], [m, 'scratch.month'], [y, 'scratch.year']];
  const ics = icsData({ title: event.calendarTitle || `${couple.partner1} & ${couple.partner2}`, start: event.start, durationMinutes: 480, location: event.place, filename: 'matrimonio.ics' });
  return html`${head(s.eyebrow, s.title)}
    ${s.lead ? html`<p class="phrase scr__lead">${s.lead}</p>` : ''}
    <div class="scr" data-state="covered">
      <div class="scr__discs" role="img" aria-label="${ctx.t('scratch.areaCovered')}"
        data-label-done="${ctx.t('scratch.areaRevealed', { date: ctx.fmt.dateLong(event.start), place: event.place })}">
        ${units.map(([v, k]) => html`<div class="disc" data-disc>
          <div class="disc__face" aria-hidden="true"><span class="disc__num${v.length > 2 ? ' disc__num--year' : ''}">${v}</span></div>
          <div class="disc__cover" aria-hidden="true"></div>
          <span class="disc__unit" aria-hidden="true">${ctx.t(k)}</span>
        </div>`)}
      </div>
      <div class="petals" aria-hidden="true"></div>
    </div>
    <p class="scr__hint" aria-live="polite">${s.hint}</p>
    <div class="scr__actions">
      <button type="button" class="link-btn scr__reveal" data-scratch-reveal>${ctx.t('scratch.reveal')}</button>
      <div class="scr__after" hidden>
        <p class="scr__message title">${s.message}</p>
        ${s.hintDone ? html`<p class="body scr__done">${s.hintDone}</p>` : ''}
        <button type="button" class="btn btn--solid scr__cta" data-ics="${ics}">${icon('calendar')}${s.cta || ctx.t('actions.addCalendar')}</button>
      </div>
    </div>`;
}

/** Porta la sezione allo stato "svelato" (usato anche dall'effetto canvas). */
export function revealScratch(el) {
  const box = el.querySelector('.scr');
  if (!box || box.dataset.state === 'revealed') return null;
  box.dataset.state = 'revealed';
  const discs = el.querySelector('.scr__discs');
  discs.setAttribute('aria-label', discs.dataset.labelDone);
  el.querySelectorAll('.disc__cover, .disc canvas').forEach((c) => c.remove());
  el.querySelector('.scr__hint').hidden = true;
  el.querySelector('[data-scratch-reveal]').hidden = true;
  el.querySelector('.scr__after').hidden = false;
  return el.querySelector('.scr__cta');
}

export function enhance(el, s, ctx) {
  bindCalendarButtons(el);
  const reveal = () => revealScratch(el);
  if (ctx.effects?.scratch) {
    ctx.effects.scratch(el, s, ctx, reveal);
    return;
  }
  el.querySelector('[data-scratch-reveal]').addEventListener('click', () => {
    reveal()?.focus({ preventScroll: true });
  });
}
