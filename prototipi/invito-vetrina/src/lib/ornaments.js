// Ornamenti e icone della direzione A, presi dalle tavole del design.
// Sono raccolti in uno sprite SVG inserito una volta sola nella pagina.
// Ogni <use> eredita fill e stroke dall'elemento che lo contiene, quindi
// gli ornamenti si ricolorano da CSS o con attributi.

import { raw } from './html.js';

const SEAL_EDGE =
  'M48.2,0.0 Q48.6,6.9 45.3,13.3 Q45.1,20.8 41.5,26.6 Q37.8,32.6 31.2,36.0 Q26.3,40.9 19.5,42.7 Q13.8,47.6 7.0,48.8 Q-0.3,52.6 -7.5,52.4 Q-15.2,51.9 -21.6,47.4 Q-28.9,45.0 -34.0,39.2 Q-38.7,33.9 -40.4,26.0 Q-46.1,20.9 -48.2,14.2 Q-50.3,7.4 -48.4,0.0 Q-49.0,-7.0 -45.8,-13.4 Q-44.5,-20.3 -39.7,-25.5 Q-37.0,-32.1 -31.4,-36.3 Q-27.8,-43.9 -22.0,-48.2 Q-15.3,-52.0 -7.4,-51.8 Q-0.0,-53.8 7.4,-51.6 Q15.1,-51.5 21.6,-47.4 Q27.6,-43.5 31.3,-36.2 Q37.6,-32.5 40.9,-26.3 Q46.7,-21.1 48.8,-14.3 Q50.4,-7.5 48.2,0.0 Z';

export const SPRITE = `
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="g-seal" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#E3D3BA"/><stop offset="0.55" stop-color="#C2A988"/><stop offset="1" stop-color="#9C8263"/>
    </radialGradient>
    <radialGradient id="g-seal-pearl" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#FBF7F1"/><stop offset="0.5" stop-color="#EFE6DA"/><stop offset="1" stop-color="#CDBFAD"/>
    </radialGradient>
    <path id="p-seal-edge" d="${SEAL_EDGE}"/>
    <!-- Ceralacca: rilievo lucido dai bordi e grana della cera -->
    <filter id="f-wax" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="dome"/>
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.7 -0.7 -0.7 0 1.65" result="ink"/>
      <feGaussianBlur in="ink" stdDeviation="0.7" result="inkSoft"/>
      <feComposite in="dome" in2="inkSoft" operator="arithmetic" k1="0" k2="1" k3="-0.55" k4="0" result="bump"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" result="noise"/>
      <feComposite in="noise" in2="bump" operator="arithmetic" k1="0" k2="0.045" k3="1" k4="0" result="bumpy"/>
      <feSpecularLighting in="bumpy" surfaceScale="2.4" specularConstant="0.75" specularExponent="22" lighting-color="#FFF6E8" result="spec">
        <feDistantLight azimuth="235" elevation="48"/>
      </feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in" result="shine"/>
      <feDiffuseLighting in="bumpy" surfaceScale="2" diffuseConstant="1.08" lighting-color="#FFF1DC" result="shade">
        <feDistantLight azimuth="235" elevation="55"/>
      </feDiffuseLighting>
      <feComposite in="SourceGraphic" in2="shade" operator="arithmetic" k1="1.05" k2="0" k3="0" k4="0" result="lit"/>
      <feComposite in="lit" in2="shine" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" result="waxy"/>
      <feComposite in="waxy" in2="SourceAlpha" operator="in"/>
    </filter>
    <path id="p-heart" d="M0,16 C-22,2 -20,-16 -9,-16 C-4,-16 -1,-12 0,-9 C1,-12 4,-16 9,-16 C20,-16 22,2 0,16 Z"/>
  </defs>

  <symbol id="o-rose" viewBox="-64 -66 128 132" overflow="visible">
    <ellipse cx="0" cy="-13" rx="9" ry="13"/>
    <ellipse cx="0" cy="-13" rx="9" ry="13" transform="rotate(60)"/>
    <ellipse cx="0" cy="-13" rx="9" ry="13" transform="rotate(120)"/>
    <ellipse cx="0" cy="-13" rx="9" ry="13" transform="rotate(180)"/>
    <ellipse cx="0" cy="-13" rx="9" ry="13" transform="rotate(240)"/>
    <ellipse cx="0" cy="-13" rx="9" ry="13" transform="rotate(300)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(30)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(102)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(174)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(246)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(318)"/>
    <circle r="5"/>
    <path d="M18,14 C34,10 46,20 52,34 C38,36 24,28 18,14 Z"/>
    <path d="M-10,22 C-8,38 -18,50 -30,56 C-34,42 -24,28 -10,22 Z"/>
    <path d="M22,-12 C36,-22 50,-20 60,-10 C46,-2 32,-4 22,-12 Z"/>
    <circle cx="44" cy="44" r="3"/><circle cx="52" cy="50" r="2.4"/><circle cx="-36" cy="64" r="2.6"/>
  </symbol>

  <symbol id="o-rose-line" viewBox="-56 -62 112 124" overflow="visible">
    <circle r="6"/>
    <path d="M0,-6 C-12,-22 12,-26 6,-10 M6,-2 C24,-8 22,14 6,6 M2,6 C8,24 -14,24 -6,6 M-6,2 C-24,4 -20,-18 -6,-4"/>
    <path d="M14,18 C34,14 48,26 54,42 C38,42 22,34 14,18 Z"/>
    <path d="M-8,24 C-8,42 -20,54 -34,60"/>
  </symbol>

  <symbol id="o-leaves" viewBox="0 0 140 18">
    <path d="M4 9h48M88 9h48" stroke="#C5B399" stroke-width="0.9" fill="none"/>
    <g fill="none" stroke="#B9A688" stroke-width="1">
      <path d="M70 3c4 3 4 9 0 12c-4-3-4-9 0-12z"/>
      <path d="M58 9c4-3 8-3 12 0c-4 3-8 3-12 0z"/>
      <path d="M82 9c-4-3-8-3-12 0c4 3 8 3 12 0z"/>
    </g>
  </symbol>

  <symbol id="o-flower5" viewBox="-10 -10 20 20">
    <ellipse cx="0" cy="-5" rx="3.5" ry="5"/>
    <ellipse cx="0" cy="-5" rx="3.5" ry="5" transform="rotate(72)"/>
    <ellipse cx="0" cy="-5" rx="3.5" ry="5" transform="rotate(144)"/>
    <ellipse cx="0" cy="-5" rx="3.5" ry="5" transform="rotate(216)"/>
    <ellipse cx="0" cy="-5" rx="3.5" ry="5" transform="rotate(288)"/>
  </symbol>

  <symbol id="o-blossom" viewBox="-32 -22 64 40">
    <path d="M-6,4 C-18,0 -28,4 -30,12 C-20,14 -10,12 -6,4 Z"/>
    <path d="M6,4 C18,0 28,4 30,12 C20,14 10,12 6,4 Z"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(60)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(120)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(180)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(240)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(300)"/>
    <circle r="4" fill="#D8CAB5"/>
  </symbol>

  <symbol id="o-sparkle" viewBox="-12 -12 24 24">
    <path d="M0,-9 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 l9,-3 z" transform="translate(0,-3)"/>
  </symbol>

  <symbol id="o-petal" viewBox="0 0 28 16">
    <path d="M2,8 c8,-10 22,-8 24,4 c-6,10 -20,10 -24,-4z"/>
  </symbol>

  <!-- Icone a tratto (24×24, stroke = currentColor) -->
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></symbol>
  <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14" rx="1.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></symbol>
  <symbol id="i-copy" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></symbol>
  <symbol id="i-external" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></symbol>
  <symbol id="i-hand" viewBox="0 0 24 24"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14.6a1.5 1.5 0 0 1 2.4-1.8L9 15"/></symbol>
  <symbol id="i-bed" viewBox="0 0 24 24"><path d="M3 19V7M3 13h18v6M21 19v-4a3 3 0 0 0-3-3h-7v1"/><circle cx="7" cy="10.5" r="1.8"/></symbol>
  <symbol id="i-car" viewBox="0 0 24 24"><path d="M5 16V8a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v8z"/><path d="M5 12h14M8 20l1.5-4M16 20l-1.5-4"/><circle cx="8.5" cy="14" r=".6"/><circle cx="15.5" cy="14" r=".6"/></symbol>
  <symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></symbol>
  <symbol id="i-alert" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.5"/></symbol>
  <symbol id="i-arrow-down" viewBox="0 0 16 26"><path d="M8 2v20"/><path d="M3 17l5 5 5-5"/></symbol>
  <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-prev" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
  <symbol id="i-next" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></symbol>
  <symbol id="i-mail" viewBox="0 0 18 14"><path d="M1 1h16v12H1z"/><path d="M1 1l8 6 8-6"/></symbol>
  <symbol id="i-speaker-off" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></symbol>
</svg>`;

export function injectSprite(doc = document) {
  if (doc.getElementById('unfold-sprite')) return;
  const holder = doc.createElement('div');
  holder.id = 'unfold-sprite';
  holder.innerHTML = SPRITE;
  doc.body.prepend(holder);
}

/** Icona a tratto: eredita il colore del testo. size = numero o [larghezza, altezza]. */
export function icon(name, size = 16, { strokeWidth = 1.5, cls = '' } = {}) {
  const [w, h] = Array.isArray(size) ? size : [size, size];
  return raw(
    `<svg class="icon ${cls}" width="${w}" height="${h}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`
  );
}

/** Divisore con foglie (divisore-foglie.svg). */
export function leaves(cls = 'divider-leaves') {
  return raw(`<svg class="${cls}" width="140" height="18" aria-hidden="true" focusable="false"><use href="#o-leaves"/></svg>`);
}

/** Rosa a rilievo: doppio tratto luce/ombra (rosa-rilievo.svg). */
export function roseRelief(cls, { flipX = false, flipY = false } = {}) {
  const t = `scale(${flipX ? -1 : 1},${flipY ? -1 : 1})`;
  return raw(
    `<svg class="${cls}" viewBox="-64 -66 128 132" overflow="visible" aria-hidden="true" focusable="false">` +
      `<g transform="${t}"><use href="#o-rose" x="-64" y="-66" width="128" height="132" fill="#EFE6D9" stroke="#FFFFFF" stroke-width="1.1"/></g>` +
      `<g transform="translate(1.2,1.4) ${t}"><use href="#o-rose" x="-64" y="-66" width="128" height="132" fill="none" stroke="#C5B399" stroke-width="0.9" stroke-opacity="0.8"/></g>` +
      `</svg>`
  );
}

/** Rosa a linea, per le sezioni su Ardesia (rosa-linea.svg). */
export function roseLine(cls, transform = '') {
  return raw(
    `<svg class="${cls}" viewBox="-56 -62 112 124" overflow="visible" aria-hidden="true" focusable="false">` +
      `<g transform="${transform}" fill="none" stroke="#DCE2EC" stroke-width="1.1" stroke-linecap="round"><use href="#o-rose-line" x="-56" y="-62" width="112" height="124"/></g></svg>`
  );
}

/** Sigillo di ceralacca col monogramma (sigillo.svg). */
export function seal({ monogram = '', size = 110, variant = 'wax', heart = false, cls = 'seal' } = {}) {
  const pearl = variant === 'pearl';
  const fill = pearl ? 'url(#g-seal-pearl)' : 'url(#g-seal)';
  const ring = pearl ? '#C2B19A' : '#8E7558';
  const ink = pearl ? '#A8977F' : '#7A6248';
  const light = pearl ? '#FFFFFF' : '#E8D9C2';
  const shadowOpacity = pearl ? 0.25 : 0.35;
  const mark = heart
    ? `<use href="#p-heart" fill="none" stroke="#EADCC6" stroke-width="2.4" transform="translate(-0.8,-0.8)"/><use href="#p-heart" fill="none" stroke="#7A6248" stroke-width="2.4"/>`
    : `<text x="-1" y="11" text-anchor="middle" font-family="Pinyon Script, cursive" font-size="34" fill="${light}" transform="translate(-0.8,-0.8)">${escapeXml(monogram)}</text>` +
      `<text x="-1" y="11" text-anchor="middle" font-family="Pinyon Script, cursive" font-size="34" fill="${ink}">${escapeXml(monogram)}</text>`;
  return raw(
    `<svg class="${cls}" width="${size}" height="${size}" viewBox="-55 -55 110 110" aria-hidden="true" focusable="false">` +
      `<use href="#p-seal-edge" fill="${pearl ? '#8E7558' : '#7E6A52'}" fill-opacity="${shadowOpacity}" transform="translate(2,4)"/>` +
      `<g filter="url(#f-wax)">` +
      `<use href="#p-seal-edge" fill="${fill}"/>` +
      `<circle r="35" fill="none" stroke="${ring}" stroke-width="2.2"/>` +
      `<circle r="35" fill="none" stroke="${pearl ? '#FFFFFF' : '#EADCC6'}" stroke-opacity="0.8" stroke-width="1" transform="translate(-0.8,-0.8)"/>` +
      (pearl ? '' : `<circle r="29" fill="none" stroke="#8E7558" stroke-opacity="0.6" stroke-width="0.8" stroke-dasharray="1.5 3"/>`) +
      mark +
      `</g></svg>`
  );
}

function escapeXml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
