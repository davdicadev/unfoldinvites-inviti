/**
 * Impostazioni della landing. Si cambiano qui, senza toccare le pagine.
 */
export const config = {
  /** Indirizzo del Worker (fase 3). Vuoto = iscrizioni non ancora attive. */
  apiBase: 'https://unfold-waitlist.chartaplanners-c5b.workers.dev',
  /**
   * Chiave pubblica (site key) di Cloudflare Turnstile, il controllo anti-robot del form.
   * È pubblica per natura: la chiave segreta sta solo nel Worker.
   */
  turnstileSiteKey: '0x4AAAAAAG0NV49hnhZWdtMW',
  /**
   * Token di Cloudflare Web Analytics (visite, senza cookie). Vuoto = script non caricato.
   * Si trova in Cloudflare → Analytics & Logs → Web Analytics → sito → "Manage site".
   */
  webAnalyticsToken: '94f7d868dc2342a9adfe55a79cd6383a',
  /** Il numero di coppie in lista appare solo da questa soglia in su (fase 4). */
  countThreshold: 50,
  /**
   * Barra "Posti gratuiti assegnati N su TOT".
   * Solo numeri reali: con null la barra resta nascosta.
   */
  seats: { assigned: null as number | null, total: null as number | null },
  /** Indirizzo pubblico del sito, usato nel link personale. */
  publicUrl: 'https://unfoldinvites.com',
  /** Dove sono pubblicate oggi le demo dei template. */
  demoBase: 'https://davdicadev.github.io/unfoldinvites-inviti/',
  /** Indirizzo di contatto per lingua (anche mittente delle email Brevo in quella lingua). */
  /** Profili social (indirizzi completi). Vuoti = colonna "Seguici" nascosta nel piè di pagina. */
  social: { instagram: '', youtube: '' },
  contactEmail: { it: 'ciao@unfoldinvites.com', en: 'hello@unfoldinvites.com' },
};
