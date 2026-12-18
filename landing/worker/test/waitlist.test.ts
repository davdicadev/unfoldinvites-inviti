import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import worker from '../src/index';
import type { Env } from '../src/types';
import { validate } from '../src/validate';
import { nameSlug } from '../src/refcode';

class MemKV {
  store = new Map<string, string>();
  async get(k: string) { return this.store.get(k) ?? null; }
  async put(k: string, v: string) { this.store.set(k, v); }
  async delete(k: string) { this.store.delete(k); }
}

type Call = { url: string; init?: RequestInit };
let calls: Call[];
let turnstileOk: boolean;
let existingContact: Record<string, unknown> | null;
let doiStatus: number;
let limiterOk: boolean;
let kv: MemKV;
let events: { name: string; label: string }[];

function env(over: Partial<Env> = {}): Env {
  return {
    BREVO_API_KEY: 'test-key',
    TURNSTILE_SECRET: 'test-secret',
    HASH_SALT: 'salt',
    ALLOWED_ORIGINS: 'https://unfoldinvites.com,https://davdicadev.github.io',
    SITE_URL: 'https://unfoldinvites.com',
    BREVO_LIST_ID: '7',
    BREVO_DOI_TEMPLATE_IT: '11',
    BREVO_DOI_TEMPLATE_EN: '',
    BREVO_REMINDER_TEMPLATE_IT: '12',
    BREVO_REMINDER_TEMPLATE_EN: '',
    WAITLIST_KV: kv as unknown as KVNamespace,
    RATE_LIMITER: { limit: async () => ({ success: limiterOk }) } as unknown as RateLimit,
    EVENTS: {
      idFromName: () => 'id',
      get: () => ({ fetch: async (_u: string, init?: RequestInit) => { events.push(JSON.parse(String(init!.body))); return new Response(null, { status: 204 }); } }),
    } as unknown as DurableObjectNamespace,
    ...over,
  };
}

const good = { nome: 'Giulia', email: 'Giulia@Example.it', mese: '6', anno: '2027', ref: '', lingua: 'it', turnstile: 'tok' };

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://unfoldinvites.com/api/waitlist', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://unfoldinvites.com', 'cf-connecting-ip': '1.2.3.4', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const bodyOf = (c: Call) => JSON.parse(String(c.init?.body));
const brevo = (path: string) => calls.filter((c) => c.url.startsWith('https://api.brevo.com/v3' + path));

beforeEach(() => {
  calls = [];
  turnstileOk = true;
  existingContact = null;
  doiStatus = 201;
  limiterOk = true;
  kv = new MemKV();
  events = [];
  vi.stubGlobal('fetch', async (input: RequestInfo, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.includes('turnstile')) return Response.json({ success: turnstileOk });
    if (url.includes('/contacts/doubleOptinConfirmation')) return new Response(null, { status: doiStatus });
    if (url.includes('/contacts/')) return existingContact ? Response.json(existingContact) : new Response('{}', { status: 404 });
    if (url.includes('/smtp/email')) return Response.json({ messageId: 'x' }, { status: 201 });
    return new Response('not mocked', { status: 500 });
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

describe('validate', () => {
  const now = new Date('2026-12-17T00:00:00Z');
  it('normalizza e accetta dati corretti', () => {
    const r = validate({ ...good, nome: '  Anna   Maria ' }, now);
    expect(r).toEqual({ ok: true, data: { nome: 'Anna Maria', email: 'giulia@example.it', mese: 6, anno: 2027, ref: null, lingua: 'it', turnstile: 'tok' } });
  });
  it('accetta nomi con accenti e apostrofi', () => {
    expect(validate({ ...good, nome: "Niccolò D'Alì" }, now).ok).toBe(true);
  });
  it('rifiuta nome vuoto, troppo lungo o con simboli', () => {
    for (const nome of ['', 'a'.repeat(61), '<script>', '123']) expect(validate({ ...good, nome }, now)).toEqual({ ok: false, error: 'nome' });
  });
  it('rifiuta email non valide e usa-e-getta', () => {
    for (const email of ['', 'a@b', 'a b@c.it', 'x@y.it<']) expect(validate({ ...good, email }, now)).toEqual({ ok: false, error: 'email' });
    expect(validate({ ...good, email: 'a@yopmail.com' }, now)).toEqual({ ok: false, error: 'email_disposable' });
  });
  it('ignora mese, anno, ref e lingua non validi', () => {
    const r = validate({ ...good, mese: '13', anno: '2019', ref: 'AB!', lingua: 'fr' }, now);
    expect(r.ok && r.data).toMatchObject({ mese: null, anno: null, ref: null, lingua: 'it' });
  });
  it('richiede il token Turnstile', () => {
    expect(validate({ ...good, turnstile: '' }, now)).toEqual({ ok: false, error: 'turnstile' });
  });
});

describe('nameSlug', () => {
  it('toglie accenti e simboli', () => {
    expect(nameSlug('Niccolò Rossi')).toBe('niccolor');
    expect(nameSlug('李')).toBe('unfold');
  });
});

describe('POST /api/waitlist', () => {
  it('iscrive un nuovo contatto con double opt-in', async () => {
    const res = await worker.fetch(post(good), env());
    expect(res.status).toBe(200);
    const data = (await res.json()) as { status: string; code: string };
    expect(data.status).toBe('ok');
    expect(data.code).toMatch(/^giulia[a-z0-9]{5}$/);
    expect(res.headers.get('access-control-allow-origin')).toBe('https://unfoldinvites.com');

    const ts = calls.find((c) => c.url.includes('turnstile'))!;
    const fd = ts.init!.body as FormData;
    expect(fd.get('secret')).toBe('test-secret');
    expect(fd.get('remoteip')).toBe('1.2.3.4');

    const [doi] = brevo('/contacts/doubleOptinConfirmation');
    expect((doi.init!.headers as Record<string, string>)['api-key']).toBe('test-key');
    const b = bodyOf(doi);
    expect(b).toMatchObject({
      email: 'giulia@example.it',
      includeListIds: [7],
      templateId: 11,
      redirectionUrl: `https://unfoldinvites.com/grazie/?code=${data.code}&confermato=1`,
      attributes: { NOME: 'Giulia', LINGUA: 'it', REF_CODE: data.code, MESE_MATRIMONIO: 6, ANNO_MATRIMONIO: 2027 },
    });
    expect(b.attributes.REFERRED_BY).toBeUndefined();
    expect(b.attributes.DATA_ISCRIZIONE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('conta le iscrizioni e quelle da referral negli eventi', async () => {
    const first = (await (await worker.fetch(post({ ...good, email: 'amica@example.it' }), env())).json()) as { code: string };
    await worker.fetch(post({ ...good, ref: first.code, lingua: 'en' }), env());
    expect(events.map((e) => `${e.name}:${e.label}`)).toEqual(['signup:it', 'signup:en', 'signup_ref:en']);
  });

  it('il codice referral non contiene né rivela l\'email', async () => {
    const res = await worker.fetch(post(good), env());
    const { code } = (await res.json()) as { code: string };
    expect(code).not.toContain('example');
    const stored = [...kv.store.entries()];
    expect(stored.some(([k, v]) => k.includes('@') || v.includes('@'))).toBe(false);
  });

  it('registra REFERRED_BY solo se il codice esiste e non è il proprio', async () => {
    const first = (await (await worker.fetch(post({ ...good, email: 'amica@example.it' }), env())).json()) as { code: string };
    calls = [];
    await worker.fetch(post({ ...good, ref: first.code }), env());
    expect(bodyOf(brevo('/contacts/doubleOptinConfirmation')[0]).attributes.REFERRED_BY).toBe(first.code);

    calls = [];
    await worker.fetch(post({ ...good, email: 'altra@example.it', ref: 'inesistente1' }), env());
    expect(bodyOf(brevo('/contacts/doubleOptinConfirmation')[0]).attributes.REFERRED_BY).toBeUndefined();
  });

  it('chi è già iscritto riceve di nuovo il link, una volta sola per ora', async () => {
    existingContact = { listIds: [7], attributes: { NOME: 'Giulia', REF_CODE: 'giuliaabcde' } };
    const res = await worker.fetch(post(good), env());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'exists' });
    const [mail] = brevo('/smtp/email');
    expect(bodyOf(mail)).toMatchObject({ templateId: 12, params: { NOME: 'Giulia', LINK: 'https://unfoldinvites.com/?ref=giuliaabcde' } });
    expect(brevo('/contacts/doubleOptinConfirmation')).toHaveLength(0);

    calls = [];
    await worker.fetch(post(good), env());
    expect(brevo('/smtp/email')).toHaveLength(0);
  });

  it('in inglese usa i template e le pagine EN', async () => {
    const e = env({ BREVO_DOI_TEMPLATE_EN: '21', BREVO_REMINDER_TEMPLATE_EN: '22' });
    const data = (await (await worker.fetch(post({ ...good, lingua: 'en' }), e)).json()) as { code: string };
    const b = bodyOf(brevo('/contacts/doubleOptinConfirmation')[0]);
    expect(b).toMatchObject({ templateId: 21, redirectionUrl: `https://unfoldinvites.com/en/thanks/?code=${data.code}&confermato=1`, attributes: { LINGUA: 'en' } });

    calls = [];
    existingContact = { listIds: [7], attributes: { NOME: 'Julia', REF_CODE: 'juliaabcde' } };
    await worker.fetch(post({ ...good, email: 'julia@example.com', lingua: 'en' }), e);
    expect(bodyOf(brevo('/smtp/email')[0])).toMatchObject({ templateId: 22, params: { LINK: 'https://unfoldinvites.com/en/?ref=juliaabcde' } });
  });

  it('in inglese senza template EN ripiega su quelli IT', async () => {
    await worker.fetch(post({ ...good, lingua: 'en' }), env());
    expect(bodyOf(brevo('/contacts/doubleOptinConfirmation')[0]).templateId).toBe(11);
  });

  it('chi non ha ancora confermato riceve di nuovo la conferma con lo stesso codice', async () => {
    const { code } = (await (await worker.fetch(post(good), env())).json()) as { code: string };
    calls = [];
    const res = await worker.fetch(post(good), env());
    expect(await res.json()).toEqual({ status: 'exists' });
    const [doi] = brevo('/contacts/doubleOptinConfirmation');
    expect(bodyOf(doi).attributes.REF_CODE).toBe(code);
  });

  it('libera il codice se Brevo rifiuta la conferma', async () => {
    doiStatus = 400;
    const res = await worker.fetch(post(good), env());
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'server' });
    expect(kv.store.size).toBe(0);
  });

  it('rifiuta un token Turnstile non valido senza chiamare Brevo', async () => {
    turnstileOk = false;
    const res = await worker.fetch(post(good), env());
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'turnstile' });
    expect(brevo('')).toHaveLength(0);
  });

  it('applica il limite per IP', async () => {
    limiterOk = false;
    const res = await worker.fetch(post(good), env());
    expect(res.status).toBe(429);
    expect(calls).toHaveLength(0);
  });

  it('rifiuta dati non validi con il campo in errore', async () => {
    const res = await worker.fetch(post({ ...good, email: 'nope' }), env());
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'email' });
    expect(calls).toHaveLength(0);
  });

  it('rifiuta origini non autorizzate, JSON rotto e corpi troppo grandi', async () => {
    expect((await worker.fetch(post(good, { origin: 'https://evil.example' }), env())).status).toBe(403);
    expect((await worker.fetch(post('{rotto'), env())).status).toBe(400);
    expect((await worker.fetch(post({ ...good, x: 'a'.repeat(5000) }), env())).status).toBe(413);
    expect((await worker.fetch(post(good, { 'content-type': 'text/plain' }), env())).status).toBe(415);
  });

  it('risponde al preflight CORS solo per le origini ammesse', async () => {
    const pre = (origin: string) =>
      worker.fetch(new Request('https://unfoldinvites.com/api/waitlist', { method: 'OPTIONS', headers: { origin } }), env());
    const ok = await pre('https://davdicadev.github.io');
    expect(ok.status).toBe(204);
    expect(ok.headers.get('access-control-allow-origin')).toBe('https://davdicadev.github.io');
    expect((await pre('https://evil.example')).status).toBe(403);
  });

  it('è prudente se Brevo non è configurato', async () => {
    const res = await worker.fetch(post(good), env({ BREVO_LIST_ID: '' }));
    expect(res.status).toBe(503);
  });

  it('non scrive mai dati personali nei log', async () => {
    doiStatus = 500;
    await worker.fetch(post(good), env());
    const logged = JSON.stringify((console.error as unknown as { mock: { calls: unknown[] } }).mock.calls);
    expect(logged).not.toMatch(/giulia|example/i);
  });

  it('usa il modello inglese se c\'è, altrimenti quello italiano', async () => {
    await worker.fetch(post({ ...good, lingua: 'en' }), env({ BREVO_DOI_TEMPLATE_EN: '21' }));
    expect(bodyOf(brevo('/contacts/doubleOptinConfirmation')[0]).templateId).toBe(21);
    calls = [];
    await worker.fetch(post({ ...good, email: 'b@example.it', lingua: 'en' }), env());
    expect(bodyOf(brevo('/contacts/doubleOptinConfirmation')[0]).templateId).toBe(11);
  });

  it('risponde 404 e 405 sulle altre richieste', async () => {
    expect((await worker.fetch(new Request('https://unfoldinvites.com/api/altro'), env())).status).toBe(404);
    expect((await worker.fetch(new Request('https://unfoldinvites.com/api/waitlist'), env())).status).toBe(405);
  });
});

describe('diagnostica', () => {
  it('senza TURNSTILE_SECRET risponde 503 e lo scrive nel log', async () => {
    const res = await worker.fetch(post(good), env({ TURNSTILE_SECRET: '' }));
    expect(res.status).toBe(503);
    expect(JSON.stringify((console.error as unknown as { mock: { calls: unknown[] } }).mock.calls)).toContain('TURNSTILE_SECRET');
  });
});

describe('contatti Brevo già esistenti', () => {
  it('un contatto fuori dalla lista d\'attesa si iscrive normalmente', async () => {
    existingContact = { listIds: [2], attributes: { NOME: 'Davide' } };
    const res = await worker.fetch(post(good), env());
    const data = (await res.json()) as { status: string; code: string };
    expect(data.status).toBe('ok');
    expect(brevo('/contacts/doubleOptinConfirmation')).toHaveLength(1);
    expect(brevo('/smtp/email')).toHaveLength(0);
  });
  it('un contatto in lista senza codice si iscrive di nuovo e riceve un codice', async () => {
    existingContact = { listIds: [7], attributes: { NOME: 'Davide' } };
    const res = await worker.fetch(post(good), env());
    expect(((await res.json()) as { status: string }).status).toBe('ok');
  });
});
