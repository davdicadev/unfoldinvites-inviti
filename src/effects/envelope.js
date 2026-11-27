// Busta chiusa a tutto schermo. Al tocco sul sigillo si apre e mostra la copertina.
// Fase 3: struttura e apertura immediata. La sequenza animata arriva nella fase 4.

import { html, toString } from '../lib/html.js';
import { seal, icon } from '../lib/ornaments.js';

const POCKET = `<svg class="env__pocket" viewBox="0 0 390 844" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="envSideL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E9DFD1"/><stop offset="1" stop-color="#F3ECE3"/></linearGradient>
<linearGradient id="envSideR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#E6DCCD"/><stop offset="1" stop-color="#F1E9DF"/></linearGradient>
<linearGradient id="envBottom" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#EBE2D5"/><stop offset="1" stop-color="#F6F0E8"/></linearGradient>
</defs>
<path d="M0,844 L0,0 L195,560 Z" fill="url(#envSideL)"/>
<path d="M390,844 L390,0 L195,560 Z" fill="url(#envSideR)"/>
<path d="M0,844 L195,520 L390,844 Z" fill="url(#envBottom)"/>
<path d="M0,844 L195,520 L390,844" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
<path d="M0,844 L195,521.5 L390,844" fill="none" stroke="#CDBDA6" stroke-opacity="0.5" stroke-width="1" vector-effect="non-scaling-stroke"/>
</svg>`;

const FLAP = `<svg class="env__flap-svg" viewBox="0 0 390 510" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="envFlap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F2EB"/><stop offset="0.55" stop-color="#F1E9DE"/><stop offset="1" stop-color="#E9DECF"/></linearGradient>
<radialGradient id="envSheen" cx="0.3" cy="0.2" r="0.7"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.8"/><stop offset="0.5" stop-color="#EEE8F2" stop-opacity="0.35"/><stop offset="1" stop-color="#E6EDF2" stop-opacity="0"/></radialGradient>
</defs>
<path d="M-4,8 L195,498 L394,8 Z" fill="#B9A688" fill-opacity="0.22" transform="translate(0,10)"/>
<path d="M-4,8 L195,498 L394,8 Z" fill="#B9A688" fill-opacity="0.16" transform="translate(0,4)"/>
<path d="M0,0 L390,0 L390,4 L195,498 L0,4 Z" fill="url(#envFlap)"/>
<path d="M0,0 L390,0 L390,4 L195,498 L0,4 Z" fill="url(#envSheen)"/>
<path d="M14,8 L195,468 L376,8" fill="none" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
<path d="M14,9.5 L195,469.5 L376,9.5" fill="none" stroke="#CDBDA6" stroke-opacity="0.55" stroke-width="0.8" vector-effect="non-scaling-stroke"/>
</svg>`;

const LINING = `<svg class="env__lining-svg" viewBox="0 0 390 510" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<path d="M0,0 L390,0 L390,4 L195,498 L0,4 Z" fill="#F6EAE5"/>
<path d="M14,8 L195,468 L376,8" fill="none" stroke="#E7D3CB" stroke-width="1" vector-effect="non-scaling-stroke"/>
</svg>`;

export function renderEnvelope(ctx) {
  const { couple, event, envelope } = ctx.content;
  return toString(html`<div class="env" data-state="closed">
    <div class="env__back" aria-hidden="true"></div>
    <div class="env__card" aria-hidden="true"></div>
    <div class="env__body" aria-hidden="true"></div>
    <div class="env__flap" aria-hidden="true"><div class="env__flap-front"></div><div class="env__flap-back"></div></div>
    <div class="env__names" aria-hidden="true">
      <p class="lbl env__eyebrow">${envelope.eyebrow}</p>
      <p class="env__name">${couple.partner1}</p>
      <p class="env__and">&amp;</p>
      <p class="env__name">${couple.partner2}</p>
    </div>
    <div class="env__seal-wrap">
      <span class="env__ring" aria-hidden="true"></span>
      <span class="env__seal">${seal({ monogram: couple.monogram, size: 110, cls: 'seal env__seal-svg' })}</span>
      <button type="button" class="env__open" aria-label="${ctx.t('envelope.open')}"></button>
    </div>
    <div class="env__date" aria-hidden="true">
      <p class="env__date-num">${ctx.fmt.dateNumeric(event.start)}</p>
      <p class="lbl">${event.place}</p>
    </div>
    <div class="env__hint" aria-hidden="true">
      ${icon('hand', 22, { strokeWidth: 1.3 })}
      <p>${envelope.hint}</p>
    </div>
  </div>`);
}

/**
 * Monta la busta sopra la pagina. Prima dell'apertura la pagina non scorre.
 * @param {HTMLElement} host
 * @param {{onOpen: () => void, animateOpen?: (env:HTMLElement, done:() => void) => void}} opts
 */
export function mountEnvelope(host, ctx, { onOpen, animateOpen } = {}) {
  host.insertAdjacentHTML('afterbegin', renderEnvelope(ctx));
  const env = host.querySelector('.env');
  env.querySelector('.env__body').innerHTML = POCKET;
  env.querySelector('.env__flap-front').innerHTML = FLAP;
  env.querySelector('.env__flap-back').innerHTML = LINING;
  document.documentElement.classList.add('is-sealed');
  const main = document.getElementById('invito');
  main?.setAttribute('inert', '');
  main?.setAttribute('aria-hidden', 'true');

  let opened = false;
  const finish = () => {
    env.remove();
    document.documentElement.classList.remove('is-sealed');
    main?.removeAttribute('inert');
    main?.removeAttribute('aria-hidden');
    const h1 = main?.querySelector('h1');
    if (h1) {
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  };

  env.querySelector('.env__open').addEventListener('click', () => {
    if (opened) return;
    opened = true;
    onOpen?.();
    if (animateOpen) animateOpen(env, finish);
    else finish();
  });

  return env;
}
