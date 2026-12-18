import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import worker from '../src/index';
import type { Env } from '../src/types';

class MemKV {
  store = new Map<string, string>();
  ttl = new Map<string, number | undefined>();
  async get(k: string) { return this.store.get(k) ?? null; }
  async put(k: string, v: string, o?: { expirationTtl?: number }) { this.store.set(k, v); this.ttl.set(k, o?.expirationTtl); }
  async delete(k: string) { this.store.delete(k); }
}

let kv: MemKV;
let calls: string[];
let listSize: number;
let referrals: number;
let brevoStatus: number;

function env(over: Partial<Env> = {}): Env {
  return {
    BREVO_API_KEY: 'k', TURNSTILE_SECRET: 's', ALLOWED_ORIGINS: 'https://unfoldinvites.com', SITE_URL: 'https://unfoldinvites.com',
    BREVO_LIST_ID: '7', BREVO_DOI_TEMPLATE_IT: '11', BREVO_DOI_TEMPLATE_EN: '', BREVO_REMINDER_TEMPLATE_IT: '12', BREVO_REMINDER_TEMPLATE_EN: '',
    COUNT_THRESHOLD: '50', WAITLIST_KV: kv as unknown as KVNamespace, ...over,
  };
}
const get = (path: string, e = env()) =>
  worker.fetch(new Request(`https://unfoldinvites.com${path}`, { headers: { origin: 'https://unfoldinvites.com' } }), e);

beforeEach(() => {
  kv = new MemKV(); calls = []; listSize = 120; referrals = 3; brevoStatus = 200;
  vi.stubGlobal('fetch', async (input: RequestInfo) => {
    const url = String(input);
    calls.push(url);
    if (brevoStatus !== 200) return Response.json({ code: 'unauthorized', message: 'Key not found' }, { status: brevoStatus });
    if (url.includes('/contacts/lists/')) return Response.json({ id: 7, uniqueSubscribers: listSize, totalSubscribers: listSize });
    if (url.includes('/contacts?')) return Response.json({ contacts: [], count: referrals });
    return new Response('not mocked', { status: 500 });
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

describe('GET /api/count', () => {
  it('restituisce il numero di iscritti confermati della lista', async () => {
    const res = await get('/api/count');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ count: 120 });
    expect(calls[0]).toBe('https://api.brevo.com/v3/contacts/lists/7');
    expect(res.headers.get('cache-control')).toContain('max-age=300');
    expect(res.headers.get('access-control-allow-origin')).toBe('https://unfoldinvites.com');
  });
  it('sotto la soglia non rivela il numero', async () => {
    listSize = 12;
    expect(await (await get('/api/count')).json()).toEqual({ count: null });
  });
  it('tiene il numero in cache per 10 minuti', async () => {
    await get('/api/count');
    await get('/api/count');
    expect(calls).toHaveLength(1);
    expect(kv.ttl.get('cache:count')).toBe(600);
  });
  it('se Brevo non risponde dà un errore generico senza dettagli', async () => {
    brevoStatus = 401;
    const res = await get('/api/count');
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'server' });
  });
  it('accetta solo GET', async () => {
    const res = await worker.fetch(new Request('https://unfoldinvites.com/api/count', { method: 'POST' }), env());
    expect(res.status).toBe(405);
  });
});

describe('GET /api/referrals', () => {
  beforeEach(() => kv.store.set('code:giulia7k2qm', 'hash'));

  it('conta gli amici confermati con quel codice', async () => {
    const res = await get('/api/referrals?code=giulia7k2qm');
    expect(await res.json()).toEqual({ count: 3 });
    const u = new URL(calls[0]);
    expect(u.pathname).toBe('/v3/contacts');
    expect(u.searchParams.get('listIds')).toBe('7');
    expect(u.searchParams.get('filter')).toBe('equals(REFERRED_BY,"giulia7k2qm")');
  });
  it('un codice inesistente vale 0 senza chiamare Brevo', async () => {
    expect(await (await get('/api/referrals?code=nessuno123')).json()).toEqual({ count: 0 });
    expect(calls).toHaveLength(0);
  });
  it('rifiuta codici non validi', async () => {
    const res = await get('/api/referrals?code=%22)%20OR%20x');
    expect(res.status).toBe(400);
    expect(calls).toHaveLength(0);
  });
  it('tiene il conteggio in cache per 5 minuti', async () => {
    await get('/api/referrals?code=giulia7k2qm');
    await get('/api/referrals?code=GIULIA7K2QM');
    expect(calls).toHaveLength(1);
    expect(kv.ttl.get('cache:ref:giulia7k2qm')).toBe(300);
  });
});
