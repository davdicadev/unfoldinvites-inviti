// Copertina: cornice ad arco, rose a rilievo, nomi, data, countdown compatto.
import { html } from '../lib/html.js';
import { roseRelief, icon } from '../lib/ornaments.js';
import { longNames } from '../lib/names.js';
import { digits, initialParts, startCountdown, valueFor } from '../lib/countdown.js';

export const meta = { tone: 'light', fullscreen: true };

export function names(couple, cls = 'names') {
  return html`<h1 class="${cls}${longNames(couple) ? ' names--long' : ''}">
    <span class="names__one">${couple.partner1}</span>
    <span class="names__and">&amp;</span>
    <span class="names__two">${couple.partner2}</span>
  </h1>`;
}

export function render(s, ctx) {
  const { couple, event } = ctx.content;
  const p = initialParts(event.start);
  const units = [
    ['days', 'countdown.daysShort'],
    ['hours', 'countdown.hoursShort'],
    ['minutes', 'countdown.minutesShort'],
    ['seconds', 'countdown.secondsShort'],
  ];
  const countdown = s.showCountdown === false
    ? ''
    : p.done
      ? html`<p class="cover__done title-script" data-reveal>${ctx.content.sections.find((x) => x.type === 'countdown')?.doneMessage ?? ''}</p>`
      : html`<div class="cover__countdown" data-reveal role="timer" aria-label="${ctx.t('countdown.label', p)}">
          ${units.map(([u, k]) => html`<div class="cdm">
            <span class="cdm__num" data-cd-unit="${u}" aria-hidden="true">${digits(valueFor(u, p))}</span>
            <span class="cdm__unit" aria-hidden="true">${ctx.t(k)}</span>
          </div>`)}
        </div>`;

  return html`
    ${roseRelief('cover__rose cover__rose--tl')}
    ${roseRelief('cover__rose cover__rose--tr', { flipX: true })}
    ${roseRelief('cover__rose cover__rose--top')}
    ${roseRelief('cover__rose cover__rose--bl')}
    ${roseRelief('cover__rose cover__rose--br', { flipX: true })}
    <div class="cover__frame" data-arch data-arch-inset="14" data-arch-variant="cover">
      <div class="cover__content">
        <p class="phrase" data-reveal>${s.intro}</p>
        <div data-reveal>${names(couple, 'names cover__names')}</div>
        <p class="phrase" data-reveal>${s.outro}</p>
        <div class="rule" data-reveal></div>
        <p class="cover__date" data-reveal>${ctx.fmt.dateLong(event.start)}</p>
        <p class="lbl cover__place" data-reveal>${event.place}</p>
        ${countdown}
        <a class="cover__arrow" href="#after-cover" data-reveal aria-label="${ctx.t('cover.scrollHint')}">${icon('arrow-down', [16, 26], { strokeWidth: 1.2 })}</a>
      </div>
    </div>
    <span id="after-cover" class="visually-hidden"></span>`;
}

export function enhance(el, s, ctx) {
  const timer = el.querySelector('.cover__countdown');
  if (!timer) return;
  startCountdown(timer, ctx.content.event.start, {
    onMinute: (p) => timer.setAttribute('aria-label', ctx.t('countdown.label', p)),
    onDigitChange: ctx.onDigitChange,
  });
}
