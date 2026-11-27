// Regali: card Cipria con angoli tagliati su Ardesia, IBAN da copiare.
import { html } from '../lib/html.js';
import { roseLine, icon } from '../lib/ornaments.js';

export const meta = { tone: 'dark' };

export function render(s, ctx) {
  return html`
    ${roseLine('gifts__rose gifts__rose--tl', 'rotate(-20)')}
    ${roseLine('gifts__rose gifts__rose--tr', 'rotate(25) scale(-1,1)')}
    ${roseLine('gifts__rose gifts__rose--bl', 'rotate(160)')}
    ${roseLine('gifts__rose gifts__rose--br', 'rotate(200) scale(-1,1)')}
    <div class="gifts__card">
      <span class="gifts__frame" aria-hidden="true"></span>
      <p class="lbl" data-reveal>${s.eyebrow}</p>
      <h2 class="title-script" data-reveal>${s.title}</h2>
      ${s.lead ? html`<p class="gifts__lead" data-reveal>${s.lead}</p>` : ''}
      ${s.text ? html`<p class="gifts__text" data-reveal>${s.text}</p>` : ''}
      ${s.iban
        ? html`<div class="iban" data-reveal>
            <span class="iban__label" id="iban-label">${ctx.t('gifts.ibanLabel', { holder: s.ibanHolder })}</span>
            <div class="iban__box">
              <span class="iban__value" aria-labelledby="iban-label">${s.iban}</span>
              <button type="button" class="iban__copy" data-copy="${s.iban.replace(/\s+/g, '')}" aria-label="${ctx.t('actions.copyIban')}">${icon('copy', 15)}<span class="iban__copy-txt">${ctx.t('actions.copy')}</span></button>
            </div>
            <span class="visually-hidden" aria-live="polite" data-copy-status></span>
          </div>`
        : ''}
      ${s.iban && s.listUrl ? html`<p class="gifts__or" data-reveal><span></span>${ctx.t('gifts.or')}<span></span></p>` : ''}
      ${s.listUrl
        ? html`<a class="btn btn--solid gifts__list" href="${s.listUrl}" target="_blank" rel="noopener" data-reveal>${s.listLabel}${icon('external')}<span class="visually-hidden"> ${ctx.t('actions.newTab')}</span></a>`
        : ''}
    </div>`;
}

export function enhance(el, s, ctx) {
  const btn = el.querySelector('[data-copy]');
  if (!btn) return;
  const label = btn.querySelector('.iban__copy-txt');
  const status = el.querySelector('[data-copy-status]');
  let reset;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
    } catch {
      // Fallback per i browser interni (WhatsApp, Instagram) senza Clipboard API
      const ta = document.createElement('textarea');
      ta.value = btn.dataset.copy;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    label.textContent = ctx.t('actions.copied');
    btn.classList.add('is-copied');
    status.textContent = ctx.t('actions.ibanCopied');
    clearTimeout(reset);
    reset = setTimeout(() => {
      label.textContent = ctx.t('actions.copy');
      btn.classList.remove('is-copied');
      status.textContent = '';
    }, 2000);
  });
}
