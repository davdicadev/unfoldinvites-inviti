export interface Env {
  // Segreti
  BREVO_API_KEY: string;
  TURNSTILE_SECRET: string;
  HASH_SALT?: string;
  /** Chiave per leggere gli eventi su /api/stats?key=… (senza: pagina disattivata). */
  STATS_KEY?: string;
  // Variabili
  ALLOWED_ORIGINS: string;
  SITE_URL: string;
  BREVO_LIST_ID: string;
  BREVO_DOI_TEMPLATE_IT: string;
  BREVO_DOI_TEMPLATE_EN: string;
  BREVO_REMINDER_TEMPLATE_IT: string;
  BREVO_REMINDER_TEMPLATE_EN: string;
  /** Il numero di coppie in lista si mostra solo da qui in su. */
  COUNT_THRESHOLD?: string;
  // Binding
  WAITLIST_KV: KVNamespace;
  RATE_LIMITER?: RateLimit;
  /** Contatori anonimi degli eventi (Durable Object EventCounter). */
  EVENTS?: DurableObjectNamespace;
}

export type Lang = 'it' | 'en';

export interface Signup {
  nome: string;
  email: string;
  mese: number | null;
  anno: number | null;
  ref: string | null;
  lingua: Lang;
  turnstile: string;
}
