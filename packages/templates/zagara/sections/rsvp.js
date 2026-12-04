// RSVP: scheda carta con Sì / No per ogni giorno, accompagnatori, allergie (con consenso) e messaggio.
// Validazione, invio al Worker, risposta salvata e modifica: logica di Madreperla, stessi agganci.
// Dopo l'invio: la porta blu ad arco, "Risposta ricevuta", il riepilogo e il calendario.
import { html } from '../../madreperla/lib/html.js';
import { bindCalendarButtons } from '../../madreperla/lib/links.js';
import { enhance as madreperlaEnhance, rsvpDays } from '../../madreperla/sections/rsvp.js';
import { icon, limone } from '../lib/ornaments.js';
import { art, icsData } from './common.js';

export const meta = {};

const alert = () => icon('alert', 16, { strokeWidth: 1.7 });

function yesNo(ctx, name, legendHtml) {
  return html`<fieldset class="field" data-field="${name}" aria-describedby="rsvp-att-err">
    ${legendHtml}
    <div class="opts">
      <label class="opt"><input type="radio" name="${name}" value="yes"><span class="opt__face">${ctx.t('rsvp.yes')}</span></label>
      <label class="opt"><input type="radio" name="${name}" value="no"><span class="opt__face">${ctx.t('rsvp.no')}</span></label>
    </div>
  </fieldset>`;
}

export function render(s, ctx) {
  const { couple, event } = ctx.content;
  const r = ctx.content.rsvp || {};
  const max = r.maxCompanions ?? 4;
  const days = rsvpDays(ctx);
  const multi = days.length > 1;
  const deadline = r.deadline ? ctx.fmt.dayMonth(`${r.deadline}T12:00:00`) : null;
  const editUntil = r.deadline ? ctx.fmt.dayMonth(`${r.deadline}T12:00:00`) : null;
  const ics = icsData({ title: event.calendarTitle || `${couple.partner1} & ${couple.partner2}`, start: event.start, durationMinutes: 480, location: event.place, filename: 'matrimonio.ics' });
  return html`<div class="rsvp" data-view="form">
      <header class="sec-head">
        <p class="lbl">${deadline ? ctx.t('rsvp.deadline', { date: deadline }) : s.eyebrow}</p>
        <h2 class="title rsvp__title">${s.title}</h2>
        ${limone('sec-head__lemon')}
        ${deadline && s.eyebrow ? html`<p class="phrase rsvp__eyebrow">${s.eyebrow}</p>` : ''}
      </header>

      <div class="rsvp__summary" role="alert" hidden>${alert()}<span></span></div>

      <form class="card rsvp__form" novalidate>
        <div class="field" data-field="name">
          <label class="field__label" for="rsvp-name">${ctx.t('rsvp.name')}</label>
          <input class="field__input" id="rsvp-name" name="name" type="text" autocomplete="name" maxlength="80" aria-describedby="rsvp-name-err">
          <p class="field__err" id="rsvp-name-err" hidden>${alert()}<span>${ctx.t('rsvp.errorName')}</span></p>
        </div>

        <div class="rsvp__days" data-field="attending">
          ${multi ? html`<p class="field__label rsvp__days-legend">${ctx.t('rsvp.daysLegend')}</p>` : ''}
          ${days.map((d) => yesNo(ctx, `day-${d.id}`,
            html`<legend class="field__label${multi ? ' rsvp__day-label' : ''}">${multi ? d.label : ctx.t('rsvp.attending')}</legend>`))}
          <p class="field__err" id="rsvp-att-err" hidden>${alert()}<span>${ctx.t(multi ? 'rsvp.errorAttendingDays' : 'rsvp.errorAttending')}</span></p>
        </div>

        <div class="field rsvp__if-yes" data-field="companions">
          <span class="field__label" id="rsvp-comp-label">${ctx.t('rsvp.companions')}</span>
          <div class="stepper-row">
            <div class="stepper" role="group" aria-labelledby="rsvp-comp-label">
              <button type="button" class="stepper__btn" data-step="-1" aria-label="${ctx.t('rsvp.companionsLess')}">${icon('minus', 18)}</button>
              <output class="stepper__val" name="companions" aria-live="polite" aria-labelledby="rsvp-comp-label">0</output>
              <button type="button" class="stepper__btn" data-step="1" aria-label="${ctx.t('rsvp.companionsMore')}" data-max="${max}">${icon('plus', 18)}</button>
            </div>
            <span class="stepper__max">${ctx.t('rsvp.companionsMax', { max })}</span>
          </div>
        </div>

        <div class="field rsvp__if-yes" data-field="allergies">
          <label class="field__label" for="rsvp-allergies">${ctx.t('rsvp.allergies')}</label>
          <input class="field__input" id="rsvp-allergies" name="allergies" type="text" maxlength="200" placeholder="${ctx.t('rsvp.allergiesPlaceholder')}">
          <label class="rsvp__consent" hidden>
            <input type="checkbox" name="allergiesConsent" aria-describedby="rsvp-consent-err">
            <span>${ctx.t('rsvp.allergiesConsent')}</span>
          </label>
          <p class="field__err" id="rsvp-consent-err" hidden>${alert()}<span>${ctx.t('rsvp.errorConsent')}</span></p>
        </div>

        <div class="field" data-field="notes">
          <label class="field__label" for="rsvp-notes">${ctx.t('rsvp.notes')}</label>
          <textarea class="field__input field__input--area" id="rsvp-notes" name="notes" rows="3" maxlength="500" placeholder="${ctx.t('rsvp.notesPlaceholder')}"></textarea>
        </div>

        <p class="rsvp__neterr" role="alert" hidden>${alert()}<span>${ctx.t('rsvp.errorNetwork')}</span></p>

        ${r.endpoint && r.turnstileSiteKey ? html`<div class="rsvp__captcha cf-turnstile" data-sitekey="${r.turnstileSiteKey}" data-size="flexible" data-language="auto"></div>` : ''}
        <button type="submit" class="btn btn--solid btn--block rsvp__submit">
          <span class="rsvp__submit-txt">${icon('send', 17)}${ctx.t('rsvp.submit')}</span>
          <span class="rsvp__sending" aria-hidden="true"><span class="rsvp__spinner"></span>${ctx.t('rsvp.sending')}…</span>
        </button>
        <p class="rsvp__sending-note" aria-hidden="true">${ctx.t('rsvp.sendingNote')}</p>
      </form>

      <div class="rsvp__done" hidden tabindex="-1">
        ${art('porta-blu', 'rsvp__art')}
        <p class="lbl rsvp__received">${icon('check', 16, { strokeWidth: 2 })}${ctx.t('rsvp.received')}</p>
        <h2 class="title rsvp__thanks"></h2>
        <p class="body rsvp__thanks-text"></p>
        <div class="card rsvp__yours">
          <p class="lbl">${ctx.t('rsvp.yours')}</p>
          <dl class="rsvp__recap" role="status"></dl>
          <div class="btn-row">
            <button type="button" class="btn btn--line rsvp__edit">${icon('edit', 16)}${ctx.t('rsvp.edit')}</button>
            <button type="button" class="btn btn--solid" data-ics="${ics}">${icon('calendar')}${ctx.t('actions.calendar')}</button>
          </div>
        </div>
        <p class="rsvp__saved">${editUntil ? ctx.t('rsvp.editUntil', { date: editUntil }) : ctx.t('rsvp.saved')}</p>
      </div>
    </div>`;
}

export function enhance(el, s, ctx) {
  bindCalendarButtons(el);
  madreperlaEnhance(el, s, ctx);
}
