// RSVP: modulo, validazione, conferma.
// Con un giorno solo: "Parteciperai? Sì / No". Con più giorni: Sì / No per ogni giorno.
// Con Essential: nome, Ci sarò / Non ci sarò e numero di persone, una risposta per tutta la festa.
// Pubblicato, invia al Worker (content.rsvp.endpoint); in anteprima simula l'invio.
// Dopo l'invio la risposta resta su questo telefono e si può modificare.
import { isSimpleRsvp, SIMPLE_RSVP_PEOPLE } from '../../core/tiers.js';
import { html, raw, toString } from '../lib/html.js';
import { icon, seal } from '../lib/ornaments.js';
import { loadSaved, RsvpError, saveLocal, submitRsvp, validateRsvp } from '../lib/rsvp-client.js';

export const meta = { tone: 'light' };

const alert = () => icon('alert', 16, { strokeWidth: 1.6 });

/** I giorni a cui si risponde: tutti quelli dell'invito (almeno uno). Con Essential solo il grande giorno. */
export function rsvpDays(ctx) {
  const all = Array.isArray(ctx.content.days) && ctx.content.days.length ? ctx.content.days : [{ id: 'd1' }];
  const days = isSimpleRsvp(ctx.content) ? [all.find((d) => d.main) ?? all[0]] : all;
  const short = (date) => new Intl.DateTimeFormat(ctx.locale, { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  return days.map((d) => ({
    id: d.id,
    label: [d.date ? ctx.fmt.dayMonth(`${d.date}T12:00:00`) : null, d.title || null].filter(Boolean).join(' · '),
    short: d.date ? short(d.date) : '',
  }));
}

/** Le parole della risposta: "Ci sarò" / "Non ci sarò" con Essential, quelle della collezione con Complete. */
export const answerText = (ctx, value) => ctx.t(`rsvp.${isSimpleRsvp(ctx.content) ? (value === 'yes' ? 'simpleYes' : 'simpleNo') : value}`);

function yesNo(ctx, name, legendHtml, describedBy) {
  return html`<fieldset class="field" data-field="${name}" aria-describedby="${describedBy}">
    ${legendHtml}
    <div class="opts">
      <label class="opt"><input type="radio" name="${name}" value="yes"><span class="opt__face">${icon('check', 16, { strokeWidth: 1.8, cls: 'opt__check' })}${answerText(ctx, 'yes')}</span></label>
      <label class="opt"><input type="radio" name="${name}" value="no"><span class="opt__face">${icon('check', 16, { strokeWidth: 1.8, cls: 'opt__check' })}${answerText(ctx, 'no')}</span></label>
    </div>
  </fieldset>`;
}

function counter(ctx, name, { minus, plus }, hint) {
  return html`<div class="field rsvp__if-yes" data-field="${name}"${name === 'people' || (name !== 'vegetarians' && ctx.content.rsvp?.maxCompanions === 0) ? raw(' hidden') : ''}>
          <span class="field__label" id="rsvp-${name}-label">${ctx.t(`rsvp.${name}`)}</span>
          <div class="stepper-row">
            <div class="stepper" role="group" aria-labelledby="rsvp-${name}-label" data-counter="${name}">
              <button type="button" class="stepper__btn" data-step="-1" aria-label="${ctx.t(`rsvp.${name}Less`)}">${minus}</button>
              <output class="stepper__val" aria-live="polite" aria-labelledby="rsvp-${name}-label">${name === 'people' ? 1 : 0}</output>
              <button type="button" class="stepper__btn" data-step="1" aria-label="${ctx.t(`rsvp.${name}More`)}">${plus}</button>
            </div>
            ${hint ? html`<span class="stepper__max">${hint}</span>` : ''}
          </div>
        </div>`;
}

/**
 * Quante persone: altri adulti e bambini (insieme, al massimo maxCompanions) e quanti
 * menù vegetariani. Senza accompagnatori ammessi si vedono solo i menù (ma il link personale
 * di un nucleo può ammetterne: lo decide enhance).
 */
export function counters(ctx, icons = { minus: '−', plus: '+' }) {
  if (isSimpleRsvp(ctx.content)) return counter(ctx, 'people', icons, ctx.t('rsvp.peopleMax', { max: SIMPLE_RSVP_PEOPLE }));
  const max = ctx.content.rsvp?.maxCompanions ?? 4;
  return html`${counter(ctx, 'companions', icons, ctx.t('rsvp.companionsMax', { max }))}
        ${counter(ctx, 'children', icons)}
        ${counter(ctx, 'vegetarians', icons)}`;
}

/** "Puoi cambiarla fino al venerdì 20 agosto": in italiano il giorno a metà frase è minuscolo. */
export function editUntilDate(ctx) {
  const d = ctx.content.rsvp?.deadline;
  if (!d) return null;
  const text = ctx.fmt.dayMonth(`${d}T12:00:00`);
  return ctx.locale.startsWith('en') ? text : text.charAt(0).toLowerCase() + text.slice(1);
}

/** Solo Complete: allergie (con consenso) e messaggio agli sposi. */
function fullFields(ctx) {
  return html`<div class="field rsvp__if-yes" data-field="allergies">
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
        </div>`;
}

export function render(s, ctx) {
  const r = ctx.content.rsvp || {};
  const days = rsvpDays(ctx);
  // onlyDays: pagina di un nucleo invitato solo ad alcuni giorni; anche con uno solo si dice quale.
  const multi = days.length > 1 || !!ctx.content.onlyDays;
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
          <input class="field__input" id="rsvp-name" name="name" type="text" autocomplete="name" maxlength="160" aria-describedby="rsvp-name-err">
          <p class="field__err" id="rsvp-name-err" hidden>${alert()}<span>${ctx.t('rsvp.errorName')}</span></p>
        </div>

        <div class="rsvp__days" data-field="attending">
          ${multi ? html`<p class="field__label rsvp__days-legend">${ctx.t(days.length > 1 ? 'rsvp.daysLegend' : 'rsvp.attending')}</p>` : ''}
          ${days.map((d) => yesNo(ctx, `day-${d.id}`,
            html`<legend class="field__label${multi ? ' rsvp__day-label' : ''}">${multi ? d.label : ctx.t('rsvp.attending')}</legend>`, 'rsvp-att-err'))}
          <p class="field__err" id="rsvp-att-err" hidden>${alert()}<span>${ctx.t(days.length > 1 ? 'rsvp.errorAttendingDays' : 'rsvp.errorAttending')}</span></p>
        </div>

        ${counters(ctx)}

        ${isSimpleRsvp(ctx.content) ? '' : fullFields(ctx)}

        <p class="rsvp__neterr" role="alert" hidden>${alert()}<span>${ctx.t('rsvp.errorNetwork')}</span></p>

        ${ctx.content.rsvp?.endpoint && ctx.content.rsvp?.turnstileSiteKey ? html`<div class="rsvp__captcha cf-turnstile" data-sitekey="${ctx.content.rsvp.turnstileSiteKey}" data-size="flexible" data-language="auto"></div>` : ''}
        ${ctx.content.rsvp?.endpoint ? html`<p class="rsvp__privacy">${ctx.t('rsvp.privacy')} <a href="/app/informativa?lang=${ctx.locale.startsWith('en') ? 'en' : 'it'}#ospiti" target="_blank" rel="noopener">${ctx.t('rsvp.privacyLink')}</a></p>` : ''}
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
        <p class="rsvp__saved">${ctx.t('rsvp.saved')}</p>
        <button type="button" class="rsvp__edit">${ctx.t('rsvp.edit')}</button>
      </div>
    </div>`;
}

function firstName(full) {
  return full.trim().split(/\s+/)[0] || full.trim();
}

const ERROR_TEXT = { rate: 'rsvp.errorRate', pin: 'rsvp.errorPin', captcha: 'rsvp.errorCaptcha', name: 'rsvp.errorName', days: 'rsvp.errorAttendingDays', consent: 'rsvp.errorConsent', closed: 'rsvp.errorClosed' };

/** Il nucleo del link personale: lo aggiunge alla pagina il Worker (workers/inviti). */
function personalGuest() {
  try {
    return JSON.parse(document.getElementById('unfold-guest').textContent);
  } catch {
    return null;
  }
}

export function enhance(el, s, ctx) {
  const root = el.querySelector('.rsvp');
  const form = root.querySelector('.rsvp__form');
  const summary = root.querySelector('.rsvp__summary');
  const done = root.querySelector('.rsvp__done');
  const consent = form.querySelector('.rsvp__consent');
  const simple = isSimpleRsvp(ctx.content);
  const guest = simple ? null : personalGuest();
  const max = simple ? SIMPLE_RSVP_PEOPLE - 1 : guest?.max ?? ctx.content.rsvp?.maxCompanions ?? 4;
  const endpoint = ctx.content.rsvp?.endpoint ?? null;
  const days = rsvpDays(ctx);
  const dayIds = days.map((d) => d.id);
  const storeKey = endpoint && guest ? `${endpoint}#${guest.code}` : endpoint;
  if (guest) {
    form.elements.name.value = guest.name;
    form.querySelector('.stepper__max').textContent = ctx.t('rsvp.companionsMax', { max });
  }
  const state = { companions: 0, children: 0, vegetarians: 0, edit: null };

  const limit = (name) => (name === 'companions' ? max - state.children : name === 'children' ? max - state.companions : 1 + state.companions + state.children);
  /** Cambia un contatore; gli altri si adeguano (bambini e adulti insieme non superano il massimo). */
  const setCount = (name, n) => {
    state[name] = Math.max(0, Math.min(limit(name), Number(n) || 0));
    state.vegetarians = Math.min(state.vegetarians, limit('vegetarians'));
    for (const el of form.querySelectorAll('[data-counter]')) {
      const key = el.dataset.counter;
      const out = el.querySelector('.stepper__val');
      // Essential: un numero solo, le persone in tutto (chi risponde più gli altri).
      const field = key === 'people' ? 'companions' : key;
      const shown = String(state[field] + (key === 'people' ? 1 : 0));
      if (out.textContent !== shown) out.textContent = shown;
      el.querySelector('[data-step="-1"]').disabled = state[field] === 0;
      el.querySelector('[data-step="1"]').disabled = state[field] >= limit(field);
    }
  };
  setCount('companions', 0);
  if (guest) form.querySelectorAll('[data-field="companions"], [data-field="children"]').forEach((f) => { f.hidden = max === 0; });
  form.querySelectorAll('[data-step]').forEach((b) =>
    b.addEventListener('click', () => {
      const key = b.closest('[data-counter]').dataset.counter;
      const name = key === 'people' ? 'companions' : key;
      setCount(name, state[name] + Number(b.dataset.step));
    })
  );

  const dayValue = (id) => {
    const v = form.elements[`day-${id}`].value;
    return v === 'yes' ? true : v === 'no' ? false : null;
  };
  const anyYes = () => dayIds.some((id) => dayValue(id) === true);
  const allNo = () => dayIds.every((id) => dayValue(id) === false);

  const syncAttending = () => {
    root.dataset.attending = anyYes() ? 'yes' : allNo() ? 'no' : '';
    form.querySelectorAll('.rsvp__if-yes').forEach((f) => { f.hidden = (simple ? !anyYes() : allNo()) || (max === 0 && ['companions', 'children'].includes(f.dataset.field)); });
  };
  const syncConsent = () => { if (consent) consent.hidden = !form.elements.allergies.value.trim(); };
  form.addEventListener('change', (e) => {
    if (e.target.name?.startsWith('day-')) {
      syncAttending();
      if (dayIds.every((id) => dayValue(id) !== null)) setFieldError('attending', null);
    }
    if (e.target.name === 'allergiesConsent' && e.target.checked) setFieldError('allergies', null);
  });
  form.elements.allergies?.addEventListener('input', syncConsent);
  form.elements.name.addEventListener('input', () => {
    if (form.elements.name.value.trim().length >= 2) setFieldError('name', null);
  });

  function setFieldError(field, key) {
    const wrap = form.querySelector(`[data-field="${field}"]`);
    const err = wrap.querySelector(':scope > .field__err');
    wrap.classList.toggle('has-error', !!key);
    if (err) err.hidden = !key;
    if (field === 'name') form.elements.name.setAttribute('aria-invalid', key ? 'true' : 'false');
    if (!form.querySelector('.has-error')) summary.hidden = true;
  }

  const read = () => {
    const attending = anyYes();
    const allergies = attending ? (form.elements.allergies?.value.trim() ?? '') : '';
    return {
      name: form.elements.name.value.trim(),
      days: Object.fromEntries(dayIds.map((id) => [id, dayValue(id)])),
      companions: attending ? state.companions : 0,
      children: attending ? state.children : 0,
      vegetarians: attending ? state.vegetarians : 0,
      allergies,
      allergiesConsent: !!allergies && form.elements.allergiesConsent.checked,
      notes: form.elements.notes?.value.trim() ?? '',
      lang: ctx.locale,
    };
  };

  /** Rimette nel modulo una risposta già data (per modificarla). */
  const fill = (data) => {
    form.elements.name.value = data.name ?? '';
    for (const id of dayIds) {
      const v = data.days?.[id];
      for (const input of form.querySelectorAll(`input[name="day-${id}"]`)) input.checked = (v === true && input.value === 'yes') || (v === false && input.value === 'no');
    }
    state.companions = state.children = state.vegetarians = 0;
    for (const name of ['companions', 'children', 'vegetarians']) setCount(name, data[name]);
    if (!simple) {
      form.elements.allergies.value = data.allergies ?? '';
      form.elements.allergiesConsent.checked = !!data.allergiesConsent;
      form.elements.notes.value = data.notes ?? '';
    }
    syncAttending();
    syncConsent();
  };

  if (form.querySelector('.cf-turnstile') && !document.querySelector('script[data-turnstile]')) {
    const sc = document.createElement('script');
    sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    sc.async = true;
    sc.dataset.turnstile = '1';
    document.head.append(sc);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = read();
    const errors = validateRsvp(data, dayIds);
    setFieldError('name', errors.name);
    setFieldError('attending', errors.attending);
    if (!simple) setFieldError('allergies', errors.consent);
    const count = Object.keys(errors).length;
    if (count) {
      summary.querySelector('span').textContent = ctx.t('rsvp.errorSummary', { count });
      summary.hidden = false;
      const first = errors.name ? form.elements.name : errors.attending ? form.querySelector('input[name^="day-"]') : form.elements.allergiesConsent;
      first.focus();
      return;
    }
    summary.hidden = true;
    const netErr = form.querySelector('.rsvp__neterr');
    netErr.hidden = true;
    root.classList.add('is-sending');
    const submit = form.querySelector('.rsvp__submit');
    submit.disabled = true;
    submit.setAttribute('aria-label', ctx.t('rsvp.sending'));
    try {
      // Verifica anti-bot (solo inviti pubblicati con la chiave Turnstile).
      const token = form.querySelector('[name="cf-turnstile-response"]')?.value || null;
      const res = await submitRsvp({ ...data, ...(token ? { turnstile: token } : {}), ...(guest ? { guest: guest.code } : {}) }, { endpoint, edit: state.edit });
      state.edit = res.id && res.token ? { id: res.id, token: res.token } : null;
      saveLocal(storeKey, { edit: state.edit, data });
      showDone(data, true);
    } catch (err) {
      const code = err instanceof RsvpError ? err.code : 'network';
      netErr.querySelector('span').textContent = ctx.t(ERROR_TEXT[code] ?? 'rsvp.errorNetwork');
      netErr.hidden = false;
      // Un token Turnstile vale una volta sola: se l'invio non è riuscito se ne chiede uno nuovo.
      try { window.turnstile?.reset(); } catch { /* widget assente */ }
    } finally {
      root.classList.remove('is-sending');
      submit.disabled = false;
      submit.removeAttribute('aria-label');
    }
  });

  function showDone(data, animated) {
    const attending = Object.values(data.days).some(Boolean);
    const name = firstName(data.name);
    done.querySelector('.rsvp__thanks').textContent = ctx.t(attending ? 'rsvp.thanksYes' : 'rsvp.thanksNo', { name });
    done.querySelector('.rsvp__thanks-text').textContent = ctx.t(attending ? 'rsvp.thanksYesText' : 'rsvp.thanksNoText');
    const yesDays = days.filter((d) => data.days[d.id]).map((d) => d.short || d.label);
    const rows = days.length > 1
      ? [[ctx.t('rsvp.summaryDays'), yesDays.length ? yesDays.join(', ') : ctx.t('rsvp.none')]]
      : [[ctx.t('rsvp.summaryAttending'), answerText(ctx, attending ? 'yes' : 'no')]];
    if (attending && simple) rows.push([ctx.t('rsvp.people'), String(data.companions + 1)]);
    else if (attending) {
      if (max > 0) rows.push([ctx.t('rsvp.companions'), String(data.companions)]);
      if (data.children) rows.push([ctx.t('rsvp.children'), String(data.children)]);
      if (data.vegetarians) rows.push([ctx.t('rsvp.vegetarians'), String(data.vegetarians)]);
    }
    done.querySelector('.rsvp__recap').innerHTML = rows
      .map(([k, v]) => toString(html`<div class="rsvp__recap-row"><dt>${k}</dt><dd>${v}</dd></div>`))
      .join('');
    done.querySelector('.rsvp__saved').hidden = !endpoint;
    const show = () => {
      root.dataset.view = 'done';
      root.querySelector('.sec-head').hidden = true;
      form.hidden = true;
      done.hidden = false;
      if (animated) {
        done.focus({ preventScroll: true });
        done.scrollIntoView({ block: 'center', behavior: ctx.reducedMotion ? 'auto' : 'smooth' });
      }
    };
    if (animated && ctx.effects?.rsvpConfirm) ctx.effects.rsvpConfirm(root, { form, done }, show, data);
    else show();
  }

  done.querySelector('.rsvp__edit').addEventListener('click', () => {
    root.dataset.view = 'form';
    done.hidden = true;
    form.hidden = false;
    form.style.opacity = '';
    form.style.transform = '';
    root.querySelector('.sec-head').hidden = false;
    form.elements.name.focus();
  });

  root.dataset.ready = '1';
  // Risposta già data da questo telefono: si mostra il riepilogo, con "Modifica".
  const saved = loadSaved(storeKey);
  if (saved?.data?.days) {
    state.edit = saved.edit ?? null;
    if (Object.keys(saved.data.days).length !== dayIds.length) saved.data.days = {};
    fill(saved.data);
    // Se gli sposi hanno cambiato i giorni, resta il modulo già compilato, da completare.
    if (dayIds.every((id) => typeof saved.data.days[id] === 'boolean')) showDone(saved.data, false);
  }
}
