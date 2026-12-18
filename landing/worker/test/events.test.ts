import { describe, it, expect, beforeEach } from 'vitest';
import worker from '../src/index';
import { parseClientEvent, statsPage } from '../src/events';
import type { Env } from '../src/types';

let recorded: { name: string; label: string }[];
let limiterOk: boolean;

// Finto Durable Object: registra le chiamate e restituisce un riepilogo fisso.
const EVENTS = {
  idFromName: () => 'id',
  get: () => ({
    fetch: async (url: string, init?: RequestInit) => {
      if (url.endsWith('/record')) {
        recorded.push(JSON.parse(String(init!.body)));
        return new Response(null, { status: 204 });
      }
      return Response.json([{ name: 'demo_open', label: 'zagara/invito/it', d7: 3, d30: 5, total: 9 }]);
    },
  }),
} as unknown as DurableObjectNamespace;

function env(over: Partial<Env> = {}): Env {
  return {
    BREVO_API_KEY: 'k', TURNSTILE_SECRET: 's', ALLOWED_ORIGINS: 'https://unfoldinvites.com', SITE_URL: 'https://unfoldinvites.com',
    BREVO_LIST_ID: '7', BREVO_DOI_TEMPLATE_IT: '11', BREVO_DOI_TEMPLATE_EN: '', BREVO_REMINDER_TEMPLATE_IT: '12', BREVO_REMINDER_TEMPLATE_EN: '',
    WAITLIST_KV: {} as KVNamespace, EVENTS, STATS_KEY: 'segreta',
    RATE_LIMITER: { limit: async () => ({ success: limiterOk }) } as unknown as RateLimit,
    ...over,
  };
}

const ev = (body: unknown, origin = 'https://unfoldinvites.com') =>
  new Request('https://w/api/event', { method: 'POST', headers: { 'content-type': 'text/plain', origin }, body: JSON.stringify(body) });

beforeEach(() => { recorded = []; limiterOk = true; });

describe('eventi', () => {
  it('accetta solo eventi e dettagli noti', () => {
    expect(parseClientEvent({ e: 'demo_open', c: 'zagara', p: 'std', l: 'en' })).toEqual({ name: 'demo_open', label: 'zagara/std/en' });
    expect(parseClientEvent({ e: 'demo_open', c: 'altro', p: 'std' })).toBeNull();
    expect(parseClientEvent({ e: 'form_open', l: 'xx' })).toEqual({ name: 'form_open', label: 'it' });
    expect(parseClientEvent({ e: 'page_view', p: 'privacy', l: 'en' })).toEqual({ name: 'page_view', label: 'privacy/en' });
    expect(parseClientEvent({ e: 'page_view', p: 'admin' })).toBeNull();
    expect(parseClientEvent({ e: 'signup' })).toBeNull();
    expect(parseClientEvent('x')).toBeNull();
  });

  it('registra un evento dal sito', async () => {
    const res = await worker.fetch(ev({ e: 'share_whatsapp', l: 'en' }), env());
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe('https://unfoldinvites.com');
    expect(recorded).toMatchObject([{ name: 'share_whatsapp', label: 'en' }]);
    expect(recorded[0]).toHaveProperty('day');
  });

  it('scarta origini sconosciute, eventi inventati e chiamate troppo frequenti', async () => {
    expect((await worker.fetch(ev({ e: 'form_open' }, 'https://altro.it'), env())).status).toBe(403);
    await worker.fetch(ev({ e: 'signup' }), env());
    limiterOk = false;
    expect((await worker.fetch(ev({ e: 'form_open' }), env())).status).toBe(204);
    expect(recorded).toHaveLength(0);
  });

  it('senza Durable Object non si rompe', async () => {
    expect((await worker.fetch(ev({ e: 'form_open' }), env({ EVENTS: undefined }))).status).toBe(204);
  });

  it('le statistiche richiedono la chiave', async () => {
    const get = (q: string) => worker.fetch(new Request(`https://w/api/stats${q}`), env());
    expect((await get('')).status).toBe(404);
    expect((await get('?key=sbagliata')).status).toBe(404);
    const ok = await get('?key=segreta');
    expect(ok.status).toBe(200);
    expect(ok.headers.get('x-robots-tag')).toBe('noindex');
    expect(await ok.text()).toContain('zagara/invito/it');
    expect((await worker.fetch(new Request('https://w/api/stats?key=x'), env({ STATS_KEY: undefined }))).status).toBe(404);
  });

  it('la pagina delle statistiche non interpreta HTML', () => {
    expect(statsPage([{ name: '<b>', label: '<i>', d7: 0, d30: 0, total: 0 }])).toContain('&lt;b&gt;');
  });
});
