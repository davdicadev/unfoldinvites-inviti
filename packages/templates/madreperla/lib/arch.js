// Cornice ad arco (cornice-arco.svg). Dal design: "si allunga solo in
// verticale". La parte alta (ogiva) resta proporzionale alla larghezza,
// i lati crescono con il contenuto. Il path viene ricalcolato quando il
// contenitore cambia dimensione.

/**
 * Path dell'arco con angoli inferiori concavi.
 * Riferimento: M44,270 C44,190 130,160 195,130 … larghezza 302, spalla 140.
 */
export function archPath(x, y, w, h, { r = 20, cap } = {}) {
  const k = w / 302;
  const H = cap ?? 140 * k;
  const c1 = 60 * k;
  const c2x = 86 * k;
  const c2y = 30 * k;
  const mid = x + w / 2;
  const R = Math.min(r, w / 4, h / 4);
  return [
    `M${x},${y + H}`,
    `C${x},${y + c1} ${x + c2x},${y + c2y} ${mid},${y}`,
    `C${x + w - c2x},${y + c2y} ${x + w},${y + c1} ${x + w},${y + H}`,
    `L${x + w},${y + h - R}`,
    `A${R},${R} 0 0 0 ${x + w - R},${y + h}`,
    `L${x + R},${y + h}`,
    `A${R},${R} 0 0 0 ${x},${y + h - R}`,
    'Z',
  ].join(' ');
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Disegna la cornice dentro ogni [data-arch] presente in root.
 * data-arch-inset: distanza della linea tratteggiata interna (px), 0 = nessuna.
 * data-arch-variant: "cover" (tripla linea luce/ombra) | "simple".
 */
export function mountArches(root) {
  const els = root.querySelectorAll('[data-arch]');
  if (!els.length) return;
  const draw = (el) => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;
    const inset = Number(el.dataset.archInset || 0);
    const radius = Number(el.dataset.archRadius || 20);
    let svg = el.querySelector(':scope > svg.arch-svg');
    if (!svg) {
      svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'arch-svg');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      el.prepend(svg);
    }
    svg.setAttribute('viewBox', `-2 -2 ${w + 4} ${h + 4}`);
    svg.setAttribute('width', w + 4);
    svg.setAttribute('height', h + 4);
    const outer = archPath(0, 0, w, h, { r: radius });
    const variant = el.dataset.archVariant || 'cover';
    let markup = '';
    if (variant === 'cover') {
      markup +=
        `<path d="${outer}" fill="none" stroke="#FFFFFF" stroke-width="2.4" transform="translate(-1.2,-1.2)"/>` +
        `<path d="${outer}" fill="none" stroke="#C9B89F" stroke-width="1.4" transform="translate(1,1.2)"/>` +
        `<path d="${outer}" fill="#F6F1EA" fill-opacity="0.55" stroke="#E7DCCB" stroke-width="1"/>`;
    } else {
      markup +=
        `<path d="${outer}" fill="none" stroke="#FFFFFF" stroke-width="2.4" transform="translate(-1.2,-1.2)"/>` +
        `<path d="${outer}" fill="#FBF8F3" fill-opacity="0.7" stroke="#C9B89F" stroke-width="1.3"/>`;
    }
    if (inset) {
      const k = (w - inset * 2) / 302;
      const inner = archPath(inset, inset * 1.3, w - inset * 2, h - inset * 1.3 - inset, { r: radius * 0.7, cap: 140 * k });
      markup += `<path d="${inner}" fill="none" stroke="#D8CAB5" stroke-width="0.8" stroke-dasharray="1 3.2"/>`;
    }
    svg.innerHTML = markup;
  };
  const ro = new ResizeObserver((entries) => entries.forEach((e) => draw(e.target)));
  els.forEach((el) => {
    draw(el);
    ro.observe(el);
  });
}
