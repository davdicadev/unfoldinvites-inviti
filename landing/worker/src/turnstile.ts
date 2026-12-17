const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export interface TurnstileResult {
  ok: boolean;
  /** Codici di errore di Cloudflare (es. "invalid-input-secret"): nessun dato personale. */
  codes: string[];
}

/** Verifica lato server il token Turnstile. Qualsiasi errore = non valido. */
export async function verifyTurnstile(token: string, secret: string, ip: string | null): Promise<TurnstileResult> {
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  try {
    const res = await fetch(VERIFY_URL, { method: 'POST', body });
    if (!res.ok) return { ok: false, codes: [`http-${res.status}`] };
    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
    return { ok: data.success === true, codes: data['error-codes'] ?? [] };
  } catch {
    return { ok: false, codes: ['network'] };
  }
}
