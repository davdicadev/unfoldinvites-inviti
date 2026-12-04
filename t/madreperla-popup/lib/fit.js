// Nomi in calligrafia: se una parola non entra nella riga, il corpo del testo
// si riduce (fino a un minimo) invece di spezzare la parola a metà.
// Il nome va a capo solo tra una parola e l'altra ("Maria / Benedetta").

const SELECTOR = '.names__one, .names__two, .env__name, .env__card-name, .scratch__title';

function longestWordWidth(el) {
  const range = document.createRange();
  let max = 0;
  const text = el.firstChild;
  if (!text || text.nodeType !== Node.TEXT_NODE) return el.scrollWidth;
  const str = text.textContent;
  let i = 0;
  for (const word of str.split(/(\s+)/)) {
    if (word.trim()) {
      range.setStart(text, i);
      range.setEnd(text, i + word.length);
      max = Math.max(max, range.getBoundingClientRect().width);
    }
    i += word.length;
  }
  return max;
}

export function fitNames(root = document, { min = 30 } = {}) {
  const els = [...root.querySelectorAll(SELECTOR)];
  els.forEach((el) => {
    el.style.removeProperty('font-size');
    const avail = el.parentElement.clientWidth;
    if (!avail) return;
    let size = parseFloat(getComputedStyle(el).fontSize);
    let guard = 0;
    while (longestWordWidth(el) > avail && size > min && guard < 30) {
      size -= 2;
      el.style.fontSize = `${size}px`;
      guard += 1;
    }
  });
  // I due nomi della coppia restano dello stesso corpo
  const groups = new Map();
  els.forEach((el) => {
    const g = el.parentElement;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(el);
  });
  groups.forEach((list) => {
    if (list.length < 2) return;
    const size = Math.min(...list.map((el) => parseFloat(getComputedStyle(el).fontSize)));
    list.forEach((el) => { el.style.fontSize = `${size}px`; });
  });
}

export function mountFit(root = document) {
  const run = () => fitNames(root);
  run();
  document.fonts?.ready.then(run);
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(run, 120); });
}
