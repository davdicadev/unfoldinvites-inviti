// Nomi in calligrafia: se una parola non entra nella riga, il corpo del testo
// si riduce (fino a un minimo) invece di spezzare la parola a metà.
// Il nome va a capo solo tra una parola e l'altra ("Maria / Benedetta").
// Se una parola non entra nemmeno al corpo minimo (18 lettere larghe), va a capo
// dove serve (classe is-squeezed): meglio un nome spezzato che un nome tagliato.
//
// Le misure sono di layout, non dello schermo: valgono anche per gli strati del
// Pop-Up, che a biglietto chiuso sono ruotati in 3D.

export const FIT_SELECTOR = [
  '.names__one', '.names__two', // copertina e chiusura
  '.env__name', '.env__card-name', // busta e biglietto dentro la busta
  '.pop__env-name', '.pop__name', // Pop-Up: busta e strato con i nomi
  '.scratch__title',
].join(', ');

// Contenitori che danno la larghezza vera: il genitore diretto può essere largo
// quanto il testo (blocchi centrati in una colonna flessibile).
const BOX = '.pop__layer, .pop__env, .env__card, .env, .sec, section, main';

const MIN = 24;

let ruler;
function wordWidths(el) {
  if (!ruler) {
    ruler = document.createElement('span');
    ruler.setAttribute('aria-hidden', 'true');
    ruler.style.cssText = 'position:absolute;left:-9999px;top:0;white-space:nowrap;visibility:hidden;pointer-events:none';
    document.body.append(ruler);
  }
  const cs = getComputedStyle(el);
  ruler.style.font = cs.font;
  ruler.style.letterSpacing = cs.letterSpacing;
  return el.textContent.split(/\s+/).filter(Boolean).map((w) => {
    ruler.textContent = w;
    return ruler.offsetWidth;
  });
}

function innerWidth(el) {
  if (!el) return Infinity;
  const cs = getComputedStyle(el);
  return el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
}

/** Larghezza disponibile per il nome: la più stretta tra il genitore e il suo contenitore. */
export function available(el) {
  return Math.min(innerWidth(el.parentElement), innerWidth(el.parentElement?.closest(BOX)));
}

export function fitNames(root = document, { min = MIN } = {}) {
  const els = [...root.querySelectorAll(FIT_SELECTOR)];
  els.forEach((el) => {
    el.style.removeProperty('font-size');
    el.classList.remove('is-squeezed');
    const avail = available(el);
    if (!avail || avail === Infinity) return;
    let size = parseFloat(getComputedStyle(el).fontSize);
    let guard = 0;
    while (Math.max(...wordWidths(el)) > avail && size > min && guard < 40) {
      size = Math.max(min, size - 2);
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
  els.forEach((el) => {
    const avail = available(el);
    if (avail && avail !== Infinity && Math.max(...wordWidths(el)) > avail) el.classList.add('is-squeezed');
  });
}

export function mountFit(root = document) {
  const run = () => fitNames(root);
  run();
  document.fonts?.ready.then(run);
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(run, 120); });
}
