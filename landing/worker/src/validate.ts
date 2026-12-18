import type { Signup } from './types';

// Domini di email usa-e-getta più diffusi: iscrizioni rifiutate.
const DISPOSABLE = new Set([
  '10minutemail.com', '10minutemail.net', 'dispostable.com', 'emailondeck.com', 'fakeinbox.com',
  'getnada.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamailblock.com', 'mailinator.com',
  'maildrop.cc', 'mailnesia.com', 'mintemail.com', 'moakt.com', 'mohmal.com', 'sharklasers.com',
  'spamgourmet.com', 'temp-mail.org', 'tempmail.com', 'tempmail.net', 'tempmailo.com', 'throwawaymail.com',
  'trashmail.com', 'trashmail.de', 'yopmail.com', 'yopmail.fr', 'yopmail.net',
]);

const EMAIL_RE = /^[^\s@"<>()[\]\\,;:]+@[^\s@"<>()[\]\\,;:]+\.[a-z]{2,}$/i;
// Lettere (anche accentate), spazi, apostrofi, trattini e punti.
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} '’.\-]*$/u;
export const REF_RE = /^[a-z0-9]{4,20}$/;

export type ValidationError = 'nome' | 'email' | 'email_disposable' | 'turnstile';

export function isDisposable(email: string): boolean {
  const domain = email.split('@')[1]?.toLowerCase() ?? '';
  return DISPOSABLE.has(domain);
}

/** Controlla e normalizza i dati del form. Restituisce i dati puliti o il primo errore. */
export function validate(raw: unknown, now = new Date()): { ok: true; data: Signup } | { ok: false; error: ValidationError } {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' ? v : '').normalize('NFC').trim();

  const nome = str(b.nome).replace(/\s+/g, ' ');
  if (!nome || nome.length > 60 || !NAME_RE.test(nome)) return { ok: false, error: 'nome' };

  const email = str(b.email).toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) return { ok: false, error: 'email' };
  if (isDisposable(email)) return { ok: false, error: 'email_disposable' };

  const turnstile = str(b.turnstile);
  if (!turnstile || turnstile.length > 2048) return { ok: false, error: 'turnstile' };

  // Facoltativi: se non validi vengono ignorati.
  const meseN = Number(str(b.mese));
  const mese = Number.isInteger(meseN) && meseN >= 1 && meseN <= 12 ? meseN : null;
  const annoN = Number(str(b.anno));
  const year = now.getUTCFullYear();
  const anno = Number.isInteger(annoN) && annoN >= year && annoN <= year + 5 ? annoN : null;
  const refRaw = str(b.ref).toLowerCase();
  const ref = REF_RE.test(refRaw) ? refRaw : null;
  const lingua = str(b.lingua) === 'en' ? 'en' : 'it';

  return { ok: true, data: { nome, email, mese, anno, ref, lingua, turnstile } };
}
