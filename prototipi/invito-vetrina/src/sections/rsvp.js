// RSVP simulato: modulo, validazione, conferma. Nessun dato salvato su server.
import { html, toString } from '../lib/html.js';
import { icon, seal } from '../lib/ornaments.js';
import { submitRsvp, validateRsvp } from '../lib/rsvp-client.js';

export const meta = { tone: 'light' };

const alert = () => icon('alert', 16, { strokeWidth: 1.6 });

export function render(s, ctx) {
  const r = ctx.content.rsvp || {};
  const max = r.maxCompanions ?? 4;
  return html`
    <div class="rsvp" data-view="form">
      <header class="sec-head">
        <p class="lbl" data-reveal>${s.eyebrow}</p>
        <h2 class="title-script rsvp__title" data-reveal>${s.title}</h2>
        ${r.deadline ? html`<p class="rsvp__deadline" data-reveal>${ctx.t('rsvp.deadline', { date: ctx.fmt.dayMonthYear(`${r.deadline}T12:00:00`) })}</p>` : ''}
      </header>

      <div class="rsvp__summary" role="alert" hidden>${alert()}<span></span></div>

      <form class="rsvp__form" novalidate data-reveal>
        <div class="field" data-field="name">
          <label class="field__label" for="rsvp-name">${ctx.t('rsvp.name')}</label>
          <input class="field__input" id="rsvp-name" name="name" type="text" autocomplete="name" maxlength="80" aria-describedby="rsvp-name-err">
          <p class="field__err" id="rsvp-name-err" hidden>${alert()}<span>${ctx.t('rsvp.errorName')}</span></p>
        </div>

        <fieldset class="field" data-field="attending" aria-describedby="rsvp-att-err">
          <legend class="field__label">${ctx.t('rsvp.attending')}</legend>
          <div class="opts">
            <label class="opt"><input type="radio" name="attending" value="yes"><span class="opt__face">${icon('check', 16, { strokeWidth: 1.8, cls: 'opt__check' })}${ctx.t('rsvp.yes')}</span></label>
            <label class="opt"><input type="radio" name="attending" value="no"><span class="opt__face">${icon('check', 16, { strokeWidth: 1.8, cls: 'opt__check' })}${ctx.t('rsvp.no')}</span></label>
          </div>
          <p class="field__err" id="rsvp-att-err" hidden>${alert()}<span>${ctx.t('rsvp.errorAttending')}</span></p>
        </fieldset>

        <div class="field rsvp__if-yes" data-field="companions">
          <span class="field__label" id="rsvp-comp-label">${ctx.t('rsvp.companions')}</span>
          <div class="stepper" role="group" aria-labelledby="rsvp-comp-label">
            <button type="button" class="stepper__btn" data-step="-1" aria-label="${ctx.t('rsvp.companionsLess')}">−</button>
            <output class="stepper__val" name="companions" aria-live="polite" aria-labelledby="rsvp-comp-label">0</output>
            <button type="button" class="stepper__btn" data-step="1" aria-label="${ctx.t('rsvp.companionsMore')}" data-max="${max}">+</button>
          </div>
        </div>

        <div class="field rsvp__if-yes" data-field="allergies">
          <label class="field__label" for="rsvp-allergies">${ctx.t('rsvp.allergies')}</label>
          <input class="field__input" id="rsvp-allergies" name="allergies" type="text" maxlength="200" placeholder="${ctx.t('rsvp.allergiesPlaceholder')}">
        </div>

        <div class="field" data-field="notes">
          <label class="field__label" for="rsvp-notes">${ctx.t('rsvp.notes')}</label>
          <textarea class="field__input field__input--area" id="rsvp-notes" name="notes" rows="3" maxlength="500" placeholder="${ctx.t('rsvp.notesPlaceholder')}"></textarea>
        </div>

        <p class="rsvp__neterr" role="alert" hidden>${alert()}<span>${ctx.t('rsvp.errorNetwork')}</span></p>

        <button type="submit" class="rsvp__submit"><span class="rsvp__submit-txt">${ctx.t('rsvp.submit')}</span><span class="rsvp__spinner" aria-hidden="true"></span></button>
      </form>

      <div class="rsvp__done" hidden tabindex="-1">
        <div class="rsvp__seal">
          <svg class="rsvp__seal-ring" width="132" height="132" viewBox="-66 -66 132 132" aria-hidden="true" focusable="false"><circle r="62" fill="none" stroke="#C9B89F" stroke-width="1" stroke-dasharray="2 5"/></svg>
          ${seal({ size: 110, heart: true, cls: 'seal rsvp__seal-wax' })}
        </div>
        <p class="lbl rsvp__sent">${ctx.t('rsvp.sent')}</p>
        <h2 class="title-script rsvp__thanks"></h2>
        <p class="rsvp__thanks-text"></p>
        <dl class="rsvp__recap" role="status"></dl>
        <button type="button" class="rsvp__edit">${ctx.t('rsvp.edit')}</button>
      </div>
    </div>`;
}

function firstName(full) {
  return full.trim().split(/\s+/)[0] || full.trim();
}

export function enhance(el, s, ctx) {
  const root = el.querySelector('.rsvp');
  const form = root.querySelector('.rsvp__form');
  const summary = root.querySelector('.rsvp__summary');
  const done = root.querySelector('.rsvp__done');
  const out = form.querySelector('.stepper__val');
  const max = ctx.content.rsvp?.maxCompanions ?? 4;
  const state = { companions: 0 };

  const setCompanions = (n) => {
    state.companions = Math.max(0, Math.min(max, n));
    out.value = String(state.companions);
    out.textContent = String(state.companions);
    form.querySelector('[data-step="-1"]').disabled = state.companions === 0;
    form.querySelector('[data-step="1"]').disabled = state.companions === max;
  };
  setCompanions(0);
  form.querySelectorAll('[data-step]').forEach((b) =>
    b.addEventListener('click', () => setCompanions(state.companions + Number(b.dataset.step)))
  );

  const syncAttending = () => {
    const v = form.elements.attending.value;
    root.dataset.attending = v || '';
    form.querySelectorAll('.rsvp__if-yes').forEach((f) => { f.hidden = v === 'no'; });
  };
  form.addEventListener('change', (e) => {
    if (e.target.name === 'attending') {
      syncAttending();
      setFieldError('attending', null);
    }
  });
  form.elements.name.addEventListener('input', () => {
    if (form.elements.name.value.trim().length >= 2) setFieldError('name', null);
  });

  function setFieldError(field, key) {
    const wrap = form.querySelector(`[data-field="${field}"]`);
    const err = wrap.querySelector('.field__err');
    wrap.classList.toggle('has-error', !!key);
    err.hidden = !key;
    if (field === 'name') form.elements.name.setAttribute('aria-invalid', key ? 'true' : 'false');
    if (!form.querySelector('.has-error')) summary.hidden = true;
  }

  const read = () => ({
    name: form.elements.name.value.trim(),
    attending: form.elements.attending.value === 'yes' ? true : form.elements.attending.value === 'no' ? false : null,
    companions: form.elements.attending.value === 'no' ? 0 : state.companions,
    allergies: form.elements.attending.value === 'no' ? '' : form.elements.allergies.value.trim(),
    notes: form.elements.notes.value.trim(),
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = read();
    const errors = validateRsvp(data);
    setFieldError('name', errors.name);
    setFieldError('attending', errors.attending);
    const count = Object.keys(errors).length;
    if (count) {
      summary.querySelector('span').textContent = ctx.t('rsvp.errorSummary', { count });
      summary.hidden = false;
      const first = errors.name ? form.elements.name : form.querySelector('input[name="attending"]');
      first.focus();
      return;
    }
    summary.hidden = true;
    form.querySelector('.rsvp__neterr').hidden = true;
    root.classList.add('is-sending');
    const submit = form.querySelector('.rsvp__submit');
    submit.disabled = true;
    submit.setAttribute('aria-label', ctx.t('rsvp.sending'));
    try {
      await submitRsvp(data, { endpoint: ctx.content.rsvp?.endpoint });
      showDone(data);
    } catch {
      form.querySelector('.rsvp__neterr').hidden = false;
    } finally {
      root.classList.remove('is-sending');
      submit.disabled = false;
      submit.removeAttribute('aria-label');
    }
  });

  function showDone(data) {
    const name = firstName(data.name);
    done.querySelector('.rsvp__thanks').textContent = ctx.t(data.attending ? 'rsvp.thanksYes' : 'rsvp.thanksNo', { name });
    done.querySelector('.rsvp__thanks-text').textContent = ctx.t(data.attending ? 'rsvp.thanksYesText' : 'rsvp.thanksNoText');
    const rows = [[ctx.t('rsvp.summaryAttending'), ctx.t(data.attending ? 'rsvp.yes' : 'rsvp.no')]];
    if (data.attending) rows.push([ctx.t('rsvp.summaryCompanions'), String(data.companions)]);
    done.querySelector('.rsvp__recap').innerHTML = rows
      .map(([k, v]) => toString(html`<div class="rsvp__recap-row"><dt>${k}</dt><dd>${v}</dd></div>`))
      .join('');
    const show = () => {
      root.dataset.view = 'done';
      root.querySelector('.sec-head').hidden = true;
      form.hidden = true;
      done.hidden = false;
      done.focus({ preventScroll: true });
      done.scrollIntoView({ block: 'center', behavior: ctx.reducedMotion ? 'auto' : 'smooth' });
    };
    if (ctx.effects?.rsvpConfirm) ctx.effects.rsvpConfirm(root, { form, done }, show, data);
    else show();
  }

  done.querySelector('.rsvp__edit').addEventListener('click', () => {
    root.dataset.view = 'form';
    done.hidden = true;
    form.hidden = false;
    root.querySelector('.sec-head').hidden = false;
    form.elements.name.focus();
  });
}
