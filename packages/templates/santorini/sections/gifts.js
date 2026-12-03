// Regali: anfora, testo, scheda bianca con intestatario e IBAN da copiare.
import { html } from '../../madreperla/lib/html.js';
import { enhance as madreperlaEnhance } from '../../madreperla/sections/gifts.js';
import { icon, ornament } from '../lib/ornaments.js';

export const meta = {};

export function render(s, ctx) {
  return html`<header class="sec-head">
      ${ornament('anfora', 64, 90, 'gifts__amphora')}
      <p class="lbl">${s.eyebrow}</p>
      <h2 class="title">${s.title}</h2>
      ${s.lead ? html`<p class="phrase gifts__lead">${s.lead}</p>` : ''}
    </header>
    ${s.text ? html`<p class="body gifts__text">${s.text}</p>` : ''}
    ${s.iban ? html`<div class="card card--white iban">
        ${s.ibanHolder ? html`<p class="lbl iban__k">${ctx.t('gifts.holder')}</p><p class="iban__holder">${s.ibanHolder}</p>` : ''}
        <p class="lbl iban__k" id="iban-label">${ctx.t('gifts.iban')}</p>
        <p class="iban__value" aria-labelledby="iban-label">${s.iban}</p>
        <button type="button" class="btn btn--solid btn--block iban__copy" data-copy="${s.iban.replace(/\s+/g, '')}">${icon('copy', 16, { cls: 'iban__ic-copy' })}${icon('check', 16, { strokeWidth: 2, cls: 'iban__ic-done' })}<span class="iban__copy-txt">${ctx.t('actions.copy')}</span></button>
        <span class="visually-hidden" aria-live="polite" data-copy-status></span>
      </div>` : ''}
    ${s.iban && s.listUrl ? html`<p class="gifts__or"><span></span>${ctx.t('gifts.or')}<span></span></p>` : ''}
    ${s.listUrl ? html`<a class="btn btn--line gifts__list" href="${s.listUrl}" target="_blank" rel="noopener">${s.listLabel}${icon('external')}<span class="visually-hidden"> ${ctx.t('actions.newTab')}</span></a>` : ''}
    <p class="phrase gifts__thanks">${ctx.t('gifts.thanks')}</p>`;
}

export const enhance = madreperlaEnhance;
