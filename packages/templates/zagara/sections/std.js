// Sezioni proprie del Save the Date e del Pop-Up Zagara (stesso stile dell'invito):
// copertina con la data grande, fascia cobalto del conto alla rovescia, "Dove" con la chiesa,
// chiusura cobalto scuro con la baia al tramonto, calendario e "Rivedi l'apertura".
import { html, lines } from '../../madreperla/lib/html.js';
import { bindCalendarButtons } from '../../madreperla/lib/links.js';
import { digits, initialParts, startCountdown, valueFor } from '../../madreperla/lib/countdown.js';
import { band, icon, limone } from '../lib/ornaments.js';
import { mountBay } from '../lib/media.js';
import { art, head, icsData, longNames, names, nameSpans, photo } from './common.js';

function weddingIcs(ctx) {
  const { couple, event } = ctx.content;
  return icsData({ title: event.calendarTitle || `${couple.partner1} & ${couple.partner2}`, start: event.start, durationMinutes: 480, location: event.place, filename: 'matrimonio.ics' });
}

function dateBits(ctx) {
  const { event } = ctx.content;
  const tz = ctx.content.meta?.timeZone || 'Europe/Rome';
  const f = (o) => new Intl.DateTimeFormat(ctx.locale, { ...o, timeZone: tz }).format(new Date(event.start));
  return { weekday: f({ weekday: 'long' }), day: f({ day: 'numeric' }), month: f({ month: 'long' }), year: f({ year: 'numeric' }) };
}

export const cover = {
  meta: { band: false, fullscreen: true },
  render(s, ctx) {
    const { couple, event } = ctx.content;
    const withPhoto = Boolean(s.photo?.src);
    const d = dateBits(ctx);
    return html`${band('band--tall')}
      <div class="branch branch--l" aria-hidden="true"></div>
      <div class="branch branch--r" aria-hidden="true"></div>
      <div class="cover cover--std">
        <p class="lbl cover__intro cover__intro--std">${s.intro}</p>
        ${names(couple)}
        ${s.outro ? html`<p class="cover__outro">${s.outro}</p>` : ''}
        ${limone('cover__lemon')}
        <div class="arch arch--tall cover__arch${withPhoto ? ' arch--photo' : ''}"><div class="arch__in">
          ${withPhoto ? photo(s.photo, 'arch__img', { eager: true }) : html`<div class="arch__bay" data-bay role="img" aria-label="${ctx.t('cover.bayAlt')}"></div>`}
        </div></div>
        <p class="bigdate" aria-label="${ctx.fmt.dateLong(event.start)}">
          <span class="bigdate__side" aria-hidden="true">${d.weekday}</span>
          <span class="bigdate__day" aria-hidden="true">${d.day}</span>
          <span class="bigdate__side" aria-hidden="true">${d.month}</span>
        </p>
        <p class="bigdate__year" aria-hidden="true">${d.year}</p>
        <p class="lbl cover__place">${event.place}</p>
        <div class="btn-row"><button type="button" class="btn btn--solid" data-ics="${weddingIcs(ctx)}">${icon('calendar')}${ctx.t('actions.addCalendar')}</button></div>
        <a class="cover__scroll" href="#after-cover" aria-label="${ctx.t('cover.scrollHint')}">${icon('arrow-down', 26, { strokeWidth: 1.3 })}</a>
      </div>
      <span id="after-cover" class="visually-hidden"></span>`;
  },
  enhance(el, s, ctx) {
    bindCalendarButtons(el);
    const bay = el.querySelector('[data-bay]');
    if (bay) mountBay(bay, ctx);
  },
};

const UNITS = [['days', 'countdown.days'], ['hours', 'countdown.hours'], ['minutes', 'countdown.minutes']];

export const countdown = {
  meta: { band: false },
  render(s, ctx) {
    const p = initialParts(ctx.content.event.start);
    return html`<div class="cdband tone-dark">
      ${s.eyebrow ? html`<p class="lbl cdband__lbl">${s.eyebrow}</p>` : ''}
      ${p.done ? html`<p class="cdband__done">${s.doneMessage}</p>` : html`<div class="cdband__row" role="timer" aria-label="${ctx.t('countdown.label', p)}">
        ${UNITS.map(([u, k]) => html`<div class="cdband__cell">
          <span class="cdband__num" data-cd-unit="${u}" aria-hidden="true">${digits(valueFor(u, p))}</span>
          <span class="cdband__unit" aria-hidden="true">${ctx.t(k)}</span>
        </div>`)}
      </div>
      ${s.after ? html`<p class="cdband__after">${s.after}</p>` : ''}`}
    </div>`;
  },
  enhance(el, s, ctx) {
    const row = el.querySelector('.cdband__row');
    if (!row) return;
    startCountdown(row, ctx.content.event.start, {
      onMinute: (p) => row.setAttribute('aria-label', ctx.t('countdown.label', p)),
      onDone: () => { row.remove(); el.querySelector('.cdband__after')?.remove(); },
    });
  },
};

export const story = {
  meta: {},
  render(s) {
    const main = (s.photos || []).find((p) => p?.src);
    return html`${head(s.eyebrow, s.title)}
      ${main ? html`<div class="arch story__arch"><div class="arch__in">${photo(main, 'arch__img')}</div></div>` : art('chiesa', 'std-where__art')}
      ${s.text ? html`<p class="body story__text">${lines(s.text)}</p>` : ''}`;
  },
};

export const closing = {
  meta: { band: false, tone: 'dark' },
  render(s, ctx) {
    const { couple, event } = ctx.content;
    return html`${art('baia-tramonto', 'stdclose__art')}
      <div class="stdclose__body">
        ${s.message ? html`<p class="stdclose__msg">${s.message}</p>` : ''}
        ${s.signoff ? html`<p class="lbl stdclose__lbl">${s.signoff}</p>` : ''}
        <p class="stdclose__names${longNames(couple) ? ' stdclose__names--long' : ''}">${nameSpans(couple)}</p>
        <p class="stdclose__date">${ctx.fmt.dateLong(event.start)}</p>
        <div class="btn-row btn-row--light">
          <button type="button" class="btn btn--cream" data-ics="${weddingIcs(ctx)}">${icon('calendar')}${ctx.t('actions.calendar')}</button>
          <button type="button" class="btn btn--line-light" data-replay hidden>${icon('replay')}${ctx.t('actions.replay')}</button>
        </div>
        <a class="closing__signature" href="https://unfoldinvites.com" target="_blank" rel="noopener" aria-label="${ctx.t('signatureLabel')}">${ctx.t('signature')}</a>
      </div>`;
  },
  enhance(el) {
    bindCalendarButtons(el);
  },
};
