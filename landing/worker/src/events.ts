// Eventi anonimi della landing (pagine viste, click sulle demo, apertura del form, iscrizioni, condivisioni).
// Solo contatori per giorno: niente IP, niente cookie, niente identificativi.
import type { Env } from './types';

export const COLLECTIONS = ['madreperla', 'santorini', 'zagara'] as const;
export const PRODUCTS = ['invito', 'std', 'popup'] as const;
const LANGS = ['it', 'en'];
export const PAGES = ['home', 'thanks', 'terms', 'privacy', 'cookie', 'notfound'] as const;

/** Eventi che il sito può inviare; "signup" e "signup_ref" li registra solo il Worker. */
const CLIENT_EVENTS = ['page_view', 'demo_open', 'form_open', 'share_whatsapp', 'share_copy'] as const;
export type EventName = (typeof CLIENT_EVENTS)[number] | 'signup' | 'signup_ref';

/** Controlla un evento arrivato dal sito: nome e dettaglio solo da liste chiuse. */
export function parseClientEvent(raw: unknown): { name: EventName; label: string } | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = String(r.e ?? '');
  if (!(CLIENT_EVENTS as readonly string[]).includes(name)) return null;
  const lang = LANGS.includes(String(r.l)) ? String(r.l) : 'it';
  if (name === 'demo_open') {
    const c = String(r.c ?? '');
    const p = String(r.p ?? '');
    if (!(COLLECTIONS as readonly string[]).includes(c) || !(PRODUCTS as readonly string[]).includes(p)) return null;
    return { name: 'demo_open', label: `${c}/${p}/${lang}` };
  }
  if (name === 'page_view') {
    const pg = String(r.p ?? '');
    if (!(PAGES as readonly string[]).includes(pg)) return null;
    return { name: 'page_view', label: `${pg}/${lang}` };
  }
  return { name: name as EventName, label: lang };
}

function day(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Registra un evento; un errore qui non deve mai bloccare l'iscrizione. */
export async function recordEvent(env: Env, name: EventName, label: string): Promise<void> {
  if (!env.EVENTS) return;
  try {
    const stub = env.EVENTS.get(env.EVENTS.idFromName('landing'));
    await stub.fetch('https://events/record', { method: 'POST', body: JSON.stringify({ day: day(), name, label }) });
  } catch {
    console.error('events: errore di scrittura');
  }
}

export interface EventRow { name: string; label: string; d7: number; d30: number; total: number }

export async function readEvents(env: Env): Promise<EventRow[]> {
  if (!env.EVENTS) return [];
  const stub = env.EVENTS.get(env.EVENTS.idFromName('landing'));
  const res = await stub.fetch(`https://events/summary?today=${day()}`);
  return (await res.json()) as EventRow[];
}

/** Durable Object con SQLite: una riga per giorno, evento e dettaglio. */
export class EventCounter {
  private sql: SqlStorage;

  constructor(state: DurableObjectState) {
    this.sql = state.storage.sql;
    this.sql.exec(
      'CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, name TEXT NOT NULL, label TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, name, label))',
    );
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/record' && req.method === 'POST') {
      const { day, name, label } = (await req.json()) as { day: string; name: string; label: string };
      this.sql.exec(
        'INSERT INTO counts (day, name, label, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, name, label) DO UPDATE SET n = n + 1',
        day, name, label,
      );
      return new Response(null, { status: 204 });
    }
    if (url.pathname === '/summary') {
      const today = url.searchParams.get('today') ?? new Date().toISOString().slice(0, 10);
      const ago = (n: number) => new Date(Date.parse(today) - n * 86400000).toISOString().slice(0, 10);
      const rows = this.sql
        .exec(
          `SELECT name, label,
             SUM(CASE WHEN day > ? THEN n ELSE 0 END) AS d7,
             SUM(CASE WHEN day > ? THEN n ELSE 0 END) AS d30,
             SUM(n) AS total
           FROM counts GROUP BY name, label ORDER BY name, total DESC`,
          ago(7), ago(30),
        )
        .toArray();
      return Response.json(rows);
    }
    return new Response(null, { status: 404 });
  }
}

const NAMES: Record<string, string> = {
  page_view: 'Pagina vista',
  demo_open: 'Apertura demo',
  form_open: 'Apertura del form',
  signup: 'Iscrizione inviata (in attesa di conferma)',
  signup_ref: 'Iscrizione da link di un amico',
  share_whatsapp: 'Condivisione su WhatsApp',
  share_copy: 'Link personale copiato',
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** Pagina semplice da aprire nel browser con la chiave segreta. */
export function statsPage(rows: EventRow[]): string {
  const body = rows.length
    ? rows
        .map((r) => `<tr><td>${esc(NAMES[r.name] ?? r.name)}</td><td>${esc(r.label)}</td><td>${r.d7}</td><td>${r.d30}</td><td>${r.total}</td></tr>`)
        .join('')
    : '<tr><td colspan="5">Ancora nessun evento.</td></tr>';
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Unfold — eventi della landing</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:24px;color:#2A2622}table{border-collapse:collapse;width:100%;max-width:820px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #E6E4E0}th{font-weight:600}td:nth-child(n+3),th:nth-child(n+3){text-align:right}p{color:#7A7068}</style></head>
<body><h1>Eventi della landing</h1><p>Contatori anonimi (giorni in UTC). Le iscrizioni confermate sono su Brevo.</p>
<table><thead><tr><th>Evento</th><th>Dettaglio</th><th>7 giorni</th><th>30 giorni</th><th>Totale</th></tr></thead><tbody>${body}</tbody></table></body></html>`;
}
