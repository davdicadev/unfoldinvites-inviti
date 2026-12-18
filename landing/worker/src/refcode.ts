import { REF_RE } from './validate';

/** Impronta dell'email (SHA-256 con sale): permette di riconoscere l'iscritto senza salvare l'email. */
export async function emailHash(email: string, salt = ''): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${email.toLowerCase()}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Parte leggibile del codice: il nome senza accenti né simboli, al massimo 8 lettere. */
export function nameSlug(nome: string): string {
  const s = nome
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 8);
  return s.length >= 2 ? s : 'unfold';
}

/** Parte casuale: 5 caratteri base36 (circa 60 milioni di combinazioni per nome). */
export function randomPart(len = 5): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return [...bytes].map((b) => alphabet[b % 36]).join('');
}

/**
 * Crea un codice referral unico (es. "giulia7k2qm") e lo registra in KV.
 * Il codice non contiene l'email né deriva da essa.
 */
export async function createRefCode(kv: KVNamespace, nome: string, hash: string): Promise<string> {
  const base = nameSlug(nome);
  for (let i = 0; i < 5; i++) {
    const code = `${base}${randomPart()}`;
    if (!REF_RE.test(code)) continue;
    if ((await kv.get(`code:${code}`)) === null) {
      await kv.put(`code:${code}`, hash);
      await kv.put(`email:${hash}`, code);
      return code;
    }
  }
  throw new Error('ref_code_collision');
}
