import type { Env } from './types';
import { countListContacts, countReferrals } from './brevo';
import { REF_RE } from './validate';

// Su workers.dev la Cache API non è disponibile: i numeri si tengono in KV per pochi minuti.
const COUNT_TTL = 600; // 10 minuti
const REFERRALS_TTL = 300; // 5 minuti

async function cached(kv: KVNamespace, key: string, ttl: number, load: () => Promise<number>): Promise<number> {
  const hit = await kv.get(key);
  if (hit !== null) return Number(hit);
  const n = await load();
  await kv.put(key, String(n), { expirationTtl: ttl });
  return n;
}

/**
 * Numero di coppie confermate in lista. Sotto la soglia risponde null,
 * così i numeri piccoli non si vedono da nessuna parte.
 */
export async function getCount(env: Env): Promise<{ count: number | null }> {
  const listId = Number(env.BREVO_LIST_ID);
  if (!env.BREVO_API_KEY || !listId) return { count: null };
  const n = await cached(env.WAITLIST_KV, 'cache:count', COUNT_TTL, () => countListContacts(env.BREVO_API_KEY, listId));
  const threshold = Number(env.COUNT_THRESHOLD) || 50;
  return { count: n >= threshold ? n : null };
}

/**
 * Amici iscritti e confermati dal link personale. Le auto-iscrizioni e le email usa-e-getta
 * sono già escluse all'iscrizione (REFERRED_BY non viene registrato).
 * Un codice che non esiste risponde 0, senza chiamare Brevo.
 */
export async function getReferrals(env: Env, rawCode: string): Promise<{ count: number } | null> {
  const code = rawCode.trim().toLowerCase();
  if (!REF_RE.test(code)) return null;
  if ((await env.WAITLIST_KV.get(`code:${code}`)) === null) return { count: 0 };
  const listId = Number(env.BREVO_LIST_ID);
  if (!env.BREVO_API_KEY || !listId) return { count: 0 };
  const n = await cached(env.WAITLIST_KV, `cache:ref:${code}`, REFERRALS_TTL, () => countReferrals(env.BREVO_API_KEY, listId, code));
  return { count: n };
}
