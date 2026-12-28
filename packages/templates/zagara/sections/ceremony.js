// Cerimonia e ricevimento: con due o più momenti, un interruttore a pillola li alterna
// (senza script si vedono tutti, uno sotto l'altro). Ogni momento: illustrazione ad arco
// (chiesa per il primo, terrazza per gli altri) e una scheda con ora, luogo, Maps e calendario.
import { html, lines } from '../../madreperla/lib/html.js';
import { bindCalendarButtons } from '../../madreperla/lib/links.js';
import { art, head, placeActions } from './common.js';

export const meta = {};

let uid = 0;

export function render(s, ctx) {
  const { couple } = ctx.content;
  const events = (s.events || []).filter(Boolean);
  if (!events.length) return '';
  const base = `cer-${uid += 1}`;
  const tabs = events.length > 1;
  return html`${head(s.eyebrow, s.title)}
    ${tabs ? html`<div class="seg" role="group" aria-label="${ctx.t('ceremony.choose')}" hidden>
      ${events.map((ev, i) => html`<button type="button" class="seg__btn" aria-pressed="${i === 0 ? 'true' : 'false'}" aria-controls="${base}-${i}">${ev.label}</button>`)}
    </div>` : ''}
    <div class="places">
      ${events.map((ev, i) => html`<article class="place" id="${base}-${i}" data-place="${i}">
        ${art(i === 0 ? 'chiesa' : 'terrazza', 'place__art')}
        <div class="card place__card">
          <h3 class="lbl place__label">${ev.label}</h3>
          <p class="place__time">${ctx.fmt.time(ev.start)}</p>
          <p class="place__venue">${ev.venue}</p>
          ${ev.address ? html`<p class="place__address">${lines(ev.address)}</p>` : ''}
          ${placeActions(ev, ctx, [ev.label, `${couple.partner1} & ${couple.partner2}`].filter(Boolean).join(' · '))}
        </div>
      </article>`)}
    </div>`;
}

export function enhance(el) {
  bindCalendarButtons(el);
  const seg = el.querySelector('.seg');
  if (!seg) return;
  const btns = [...seg.querySelectorAll('.seg__btn')];
  const places = [...el.querySelectorAll('.place')];
  const show = (i) => {
    btns.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    places.forEach((p, j) => { p.hidden = i !== j; });
  };
  seg.hidden = false;
  el.classList.add('has-tabs');
  btns.forEach((b, i) => b.addEventListener('click', () => show(i)));
  // Su schermi larghi le schede stanno affiancate: l'interruttore non serve.
  const wide = matchMedia('(min-width: 900px)');
  const sync = () => {
    if (wide.matches) { places.forEach((p) => { p.hidden = false; }); seg.hidden = true; }
    else { seg.hidden = false; show(Math.max(0, btns.findIndex((b) => b.getAttribute('aria-pressed') === 'true'))); }
  };
  wide.addEventListener?.('change', sync);
  sync();
}
