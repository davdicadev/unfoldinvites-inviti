// Eventi anonimi verso il Worker (/api/event): solo nome e dettaglio, niente cookie né identificativi.
// Il Worker accetta solo eventi da una lista chiusa; vedi worker/src/events.ts.
import { config } from '../config';

export function track(e: string, data: Record<string, string> = {}): void {
  if (!config.apiBase) return;
  try {
    // text/plain + no-cors: nessuna richiesta preliminare; keepalive: arriva anche se la pagina cambia.
    void fetch(`${config.apiBase.replace(/\/$/, '')}/api/event`, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: { 'content-type': 'text/plain' },
      body: JSON.stringify({ e, l: document.documentElement.lang || 'it', ...data }),
    }).catch(() => {});
  } catch {
    /* le statistiche non devono mai disturbare la pagina */
  }
}

/** Click su "Apri l'invito" e sulle altre demo: [data-demo]=collezione, [data-demo-p]=prodotto. */
export function trackDemoClicks(): void {
  document.addEventListener('click', (ev) => {
    const a = (ev.target as Element | null)?.closest<HTMLAnchorElement>('a[data-demo]');
    if (a) track('demo_open', { c: a.dataset.demo ?? '', p: a.dataset.demoP ?? 'invito' });
  });
}
