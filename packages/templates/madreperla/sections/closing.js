// Chiusura: testata Ardesia con onda, sigillo di ceralacca, firma degli sposi e di Unfold.
import { html, raw } from '../lib/html.js';
import { icon, roseLine } from '../lib/ornaments.js';
import { waxSeal } from '../lib/wax.js';
import { names } from './cover.js';

export const meta = { tone: 'light', glow: 'rose', flush: true };

const HEAD = raw(`<div class="closing__head tone-dark" aria-hidden="true">
<svg width="390" height="150" viewBox="0 0 390 150" focusable="false"><g fill="none" stroke="#DCE2EC" stroke-opacity="0.35" stroke-width="1.1" stroke-linecap="round">
<g transform="translate(195,40) scale(0.85)"><circle r="5"/><path d="M0,-5 C-10,-18 10,-22 5,-8 M5,-2 C20,-6 18,12 5,5 M2,5 C6,20 -12,20 -5,5 M-5,2 C-20,3 -17,-15 -5,-3"/></g>
</g></svg>
${roseLine('closing__rose closing__rose--l', 'rotate(-15)').value}${roseLine('closing__rose closing__rose--r', 'rotate(15) scale(-1,1)').value}
<svg class="closing__wave" viewBox="0 0 390 24" preserveAspectRatio="none" focusable="false"><path d="M0,0 V10 C20,22 40,22 56,10 C74,24 98,24 114,10 C132,24 156,24 174,10 C186,20 204,20 216,10 C234,24 258,24 276,10 C292,24 316,24 334,10 C350,22 370,22 390,10 V0 Z" fill="#3E4E6B"/></svg>
</div>`);

export function render(s, ctx) {
  const { couple, event } = ctx.content;
  return html`
    ${HEAD}
    <div class="closing__body">
      <div data-reveal>${waxSeal(couple, 'closing__seal')}</div>
      <p class="closing__msg" data-reveal>${s.message}</p>
      <p class="closing__signoff" data-reveal>${s.signoff}</p>
      <div data-reveal>${names(couple, 'names closing__names')}</div>
      <p class="lbl closing__date" data-reveal>${ctx.fmt.dateNumeric(event.start)} · ${event.city}</p>
      ${raw(ctx.brandMarkup ?? '')}
      <a class="signature closing__signature" href="https://unfoldinvites.com" target="_blank" rel="noopener" aria-label="${ctx.t('signatureLabel')}">${icon('mail', [18, 14], { strokeWidth: 1.1 })}${ctx.t('signature')}</a>
    </div>`;
}
