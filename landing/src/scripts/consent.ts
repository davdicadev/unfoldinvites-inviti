// Pagine viste (contatore anonimo di prima parte, sempre attivo) e banner per Cloudflare Web Analytics,
// che si carica solo dopo "Accetta". La scelta resta nel browser (localStorage) per 6 mesi:
// linee guida del Garante del 10 giugno 2021 (X = rifiuto, nessun consenso con lo scorrimento,
// nessuna nuova richiesta prima di 6 mesi, scelta modificabile in ogni momento).
import { track } from './track';

const KEY = 'unfold_consent';
const MAX_AGE = 1000 * 60 * 60 * 24 * 182;

type Choice = { a: 0 | 1; t: number };

function read(): Choice | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Choice | null;
    return c && (c.a === 0 || c.a === 1) && Date.now() - c.t < MAX_AGE ? c : null;
  } catch {
    return null;
  }
}

function save(a: 0 | 1) {
  try { localStorage.setItem(KEY, JSON.stringify({ a, t: Date.now() })); } catch { /* modalità privata: vale per questa visita */ }
}

let loaded = false;
function loadAnalytics(token: string) {
  if (loaded) return;
  loaded = true;
  const s = document.createElement('script');
  s.type = 'module';
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.dataset.cfBeacon = JSON.stringify({ token });
  document.body.append(s);
}

function init() {
  const page = document.body.dataset.page;
  if (page) track('page_view', { p: page });

  const banner = document.querySelector<HTMLElement>('[data-consent]');
  const token = banner?.dataset.token;
  if (!banner || !token) return;

  const show = () => { banner.hidden = false; };
  const hide = () => { banner.hidden = true; };
  const choose = (a: 0 | 1) => {
    const was = read()?.a ?? (loaded ? 1 : 0);
    save(a);
    hide();
    if (a) loadAnalytics(token);
    else if (was === 1 && loaded) location.reload(); // revoca: ricarica senza lo script
  };

  banner.querySelector('[data-consent-accept]')?.addEventListener('click', () => choose(1));
  banner.querySelectorAll('[data-consent-reject]').forEach((b) => b.addEventListener('click', () => choose(0)));
  document.querySelectorAll('[data-consent-open]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    show();
    banner.querySelector<HTMLElement>('[data-consent-accept]')?.focus();
  }));

  const c = read();
  if (c?.a === 1) loadAnalytics(token);
  else if (!c) show();
}

init();
