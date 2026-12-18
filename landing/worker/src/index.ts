import type { Env, Signup } from './types';
import { validate } from './validate';
import { verifyTurnstile } from './turnstile';
import { emailHash, createRefCode } from './refcode';
import { BrevoError, getContact, sendDoubleOptIn, sendTemplateEmail } from './brevo';
import { getCount, getReferrals } from './stats';
import { parseClientEvent, readEvents, recordEvent, statsPage } from './events';

export { EventCounter } from './events';

const MAX_BODY = 4096;
// Chi è già iscritto riceve di nuovo l'email al massimo una volta ogni ora.
const RESEND_TTL = 3600;

function allowedOrigin(req: Request, env: Env): string | null {
  const origin = req.headers.get('origin');
  if (!origin) return null;
  const list = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  return list.includes(origin) ? origin : null;
}

function json(body: unknown, status: number, origin: string | null, extra: Record<string, string> = {}): Response {
  const h: Record<string, string> = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extra,
  };
  if (origin) {
    h['access-control-allow-origin'] = origin;
    h['vary'] = 'Origin';
  }
  return new Response(JSON.stringify(body), { status, headers: h });
}

function preflight(origin: string | null): Response {
  if (!origin) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': origin,
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '86400',
      vary: 'Origin',
    },
  });
}

function num(v: string | undefined): number {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

async function handleWaitlist(req: Request, env: Env, origin: string | null): Promise<Response> {
  // Chiamate da siti non autorizzati: rifiutate.
  if (req.headers.get('origin') && !origin) return json({ error: 'origin' }, 403, null);
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) return json({ error: 'bad_request' }, 415, origin);

  const ip = req.headers.get('cf-connecting-ip');
  if (env.RATE_LIMITER) {
    const { success } = await env.RATE_LIMITER.limit({ key: `waitlist:${ip ?? 'unknown'}` });
    if (!success) return json({ error: 'rate_limited' }, 429, origin, { 'retry-after': '60' });
  }

  const text = await req.text();
  if (text.length > MAX_BODY) return json({ error: 'bad_request' }, 413, origin);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ error: 'bad_request' }, 400, origin);
  }

  const v = validate(raw);
  if (!v.ok) return json({ error: v.error }, v.error === 'turnstile' ? 403 : 400, origin);
  const s: Signup = v.data;

  if (!env.TURNSTILE_SECRET) {
    console.error('waitlist: TURNSTILE_SECRET mancante');
    return json({ error: 'unavailable' }, 503, origin);
  }
  const ts = await verifyTurnstile(s.turnstile, env.TURNSTILE_SECRET, ip);
  if (!ts.ok) {
    console.error('waitlist: Turnstile rifiutato', ts.codes.join(',') || 'senza codice');
    return json({ error: 'turnstile' }, 403, origin);
  }

  const listId = num(env.BREVO_LIST_ID);
  const doiTemplate = num(s.lingua === 'en' ? env.BREVO_DOI_TEMPLATE_EN || env.BREVO_DOI_TEMPLATE_IT : env.BREVO_DOI_TEMPLATE_IT);
  if (!env.BREVO_API_KEY || !listId || !doiTemplate) {
    console.error('waitlist: configurazione Brevo incompleta', [!env.BREVO_API_KEY && 'BREVO_API_KEY', !listId && 'BREVO_LIST_ID', !doiTemplate && 'BREVO_DOI_TEMPLATE'].filter(Boolean).join(','));
    return json({ error: 'unavailable' }, 503, origin);
  }

  const site = env.SITE_URL.replace(/\/$/, '');
  // Pagine nella lingua di chi si iscrive (stessi percorsi del sito, vedi landing/src/i18n).
  const home = s.lingua === 'en' ? `${site}/en/` : `${site}/`;
  const thanks = s.lingua === 'en' ? `${site}/en/thanks/` : `${site}/grazie/`;
  const hash = await emailHash(s.email, env.HASH_SALT);
  const savedCode = await env.WAITLIST_KV.get(`email:${hash}`);
  const contact = await getContact(env.BREVO_API_KEY, s.email);

  // Già iscritto? Conta solo la lista d'attesa: un contatto Brevo qualsiasi (es. l'indirizzo
  // dell'account) che non è nella lista si iscrive come tutti gli altri.
  const inList = !!contact?.listIds?.includes(listId);
  const listCode = inList ? String(contact?.attributes?.REF_CODE ?? '') || savedCode || '' : '';
  if (listCode || savedCode) {
    // Nessun dato rivelato: rimandiamo l'email, al massimo una volta all'ora.
    const throttled = (await env.WAITLIST_KV.get(`resend:${hash}`)) !== null;
    if (!throttled) {
      await env.WAITLIST_KV.put(`resend:${hash}`, '1', { expirationTtl: RESEND_TTL });
      if (listCode) {
        const tpl = num(s.lingua === 'en' ? env.BREVO_REMINDER_TEMPLATE_EN || env.BREVO_REMINDER_TEMPLATE_IT : env.BREVO_REMINDER_TEMPLATE_IT);
        if (tpl) {
          await sendTemplateEmail(env.BREVO_API_KEY, { email: s.email }, tpl, {
            NOME: String(contact?.attributes?.NOME || s.nome),
            LINK: `${home}?ref=${listCode}`,
          });
        }
      } else if (savedCode) {
        // Non ha ancora confermato: rimandiamo l'email di conferma con lo stesso codice.
        await sendDoubleOptIn(env.BREVO_API_KEY, {
          email: s.email,
          attributes: attributes(s, savedCode, ''),
          listId,
          templateId: doiTemplate,
          redirectionUrl: `${thanks}?code=${savedCode}&confermato=1`,
        });
      }
    }
    return json({ status: 'exists' }, 200, origin);
  }

  // Nuovo iscritto.
  const code = await createRefCode(env.WAITLIST_KV, s.nome, hash);
  let referredBy = '';
  if (s.ref && s.ref !== code) {
    const owner = await env.WAITLIST_KV.get(`code:${s.ref}`);
    if (owner && owner !== hash) referredBy = s.ref;
  }
  try {
    await sendDoubleOptIn(env.BREVO_API_KEY, {
      email: s.email,
      attributes: attributes(s, code, referredBy),
      listId,
      templateId: doiTemplate,
      redirectionUrl: `${thanks}?code=${code}&confermato=1`,
    });
  } catch (err) {
    // Senza email di conferma il codice non serve: lo liberiamo così si può riprovare.
    await env.WAITLIST_KV.delete(`code:${code}`);
    await env.WAITLIST_KV.delete(`email:${hash}`);
    throw err;
  }
  await recordEvent(env, 'signup', s.lingua);
  if (referredBy) await recordEvent(env, 'signup_ref', s.lingua);
  return json({ status: 'ok', code }, 200, origin);
}

function attributes(s: Signup, code: string, referredBy: string): Record<string, string | number> {
  const a: Record<string, string | number> = {
    NOME: s.nome,
    LINGUA: s.lingua,
    REF_CODE: code,
    DATA_ISCRIZIONE: today(),
  };
  if (s.mese) a.MESE_MATRIMONIO = s.mese;
  if (s.anno) a.ANNO_MATRIMONIO = s.anno;
  if (referredBy) a.REFERRED_BY = referredBy;
  return a;
}

async function handleEvent(req: Request, env: Env, origin: string | null): Promise<Response> {
  // Solo dal sito: niente Origin o Origin sconosciuta = scartato.
  if (!origin) return new Response(null, { status: 403 });
  const done = () => new Response(null, { status: 204, headers: { 'access-control-allow-origin': origin, vary: 'Origin' } });
  if (env.RATE_LIMITER) {
    const { success } = await env.RATE_LIMITER.limit({ key: `event:${req.headers.get('cf-connecting-ip') ?? 'unknown'}` });
    if (!success) return done();
  }
  const text = await req.text();
  if (text.length > 512) return done();
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return done();
  }
  const ev = parseClientEvent(raw);
  if (ev) await recordEvent(env, ev.name, ev.label);
  return done();
}

/** Confronto a tempo costante (tramite hash) per la chiave delle statistiche. */
async function sameKey(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map((v) => crypto.subtle.digest('SHA-256', enc.encode(v))));
  const ux = new Uint8Array(x), uy = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < ux.length; i++) diff |= ux[i] ^ uy[i];
  return diff === 0;
}

async function handleStats(url: URL, env: Env): Promise<Response> {
  const key = url.searchParams.get('key') ?? '';
  if (!env.STATS_KEY || !(await sameKey(key, env.STATS_KEY))) return json({ error: 'not_found' }, 404, null);
  return new Response(statsPage(await readEvents(env)), {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' },
  });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const origin = allowedOrigin(req, env);

    if (url.pathname === '/api/waitlist') {
      if (req.method === 'OPTIONS') return preflight(origin);
      if (req.method !== 'POST') return json({ error: 'method' }, 405, origin, { allow: 'POST, OPTIONS' });
      try {
        return await handleWaitlist(req, env, origin);
      } catch (err) {
        // Solo il passaggio fallito: mai email, nomi o corpo della richiesta nei log.
        console.error('waitlist: errore', err instanceof BrevoError ? err.message : 'interno');
        return json({ error: 'server' }, 502, origin);
      }
    }
    if (url.pathname === '/api/event') {
      if (req.method !== 'POST') return json({ error: 'method' }, 405, origin, { allow: 'POST' });
      return handleEvent(req, env, origin);
    }
    if (url.pathname === '/api/stats') {
      if (req.method !== 'GET') return json({ error: 'method' }, 405, null, { allow: 'GET' });
      return handleStats(url, env);
    }
    if (url.pathname === '/api/count' || url.pathname === '/api/referrals') {
      if (req.method !== 'GET') return json({ error: 'method' }, 405, origin, { allow: 'GET' });
      // I numeri cambiano lentamente: il browser può tenerli qualche minuto.
      const cache = { 'cache-control': 'public, max-age=300' };
      try {
        if (url.pathname === '/api/count') return json(await getCount(env), 200, origin, cache);
        const data = await getReferrals(env, url.searchParams.get('code') ?? '');
        return data ? json(data, 200, origin, cache) : json({ error: 'code' }, 400, origin);
      } catch (err) {
        console.error('stats: errore', err instanceof BrevoError ? err.message : 'interno');
        return json({ error: 'server' }, 502, origin);
      }
    }
    return json({ error: 'not_found' }, 404, origin);
  },
} satisfies ExportedHandler<Env>;
