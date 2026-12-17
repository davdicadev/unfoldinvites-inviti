const API = 'https://api.brevo.com/v3';

export class BrevoError extends Error {
  constructor(public step: string, public status: number, detail = '') {
    super(`brevo_${step}_${status}${detail ? ` ${detail}` : ''}`);
  }
}

/** Codice e messaggio d'errore di Brevo, con eventuali indirizzi email oscurati. */
async function brevoError(step: string, res: Response): Promise<BrevoError> {
  const body = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
  const detail = [body.code, body.message].filter(Boolean).join(': ').replace(/[^\s@]+@[^\s@]+/g, '[email]').slice(0, 200);
  return new BrevoError(step, res.status, detail);
}

function headers(apiKey: string): HeadersInit {
  return { 'api-key': apiKey, accept: 'application/json', 'content-type': 'application/json' };
}

export interface BrevoContact {
  attributes?: Record<string, unknown>;
  listIds?: number[];
}

/** Restituisce il contatto se esiste già in Brevo (cioè ha confermato), altrimenti null. */
export async function getContact(apiKey: string, email: string): Promise<BrevoContact | null> {
  const res = await fetch(`${API}/contacts/${encodeURIComponent(email)}`, { headers: headers(apiKey) });
  if (res.status === 404) return null;
  if (!res.ok) throw await brevoError('get', res);
  return (await res.json()) as BrevoContact;
}

export interface DoiInput {
  email: string;
  attributes: Record<string, string | number>;
  listId: number;
  templateId: number;
  redirectionUrl: string;
}

/** Avvia il double opt-in: Brevo invia l'email di conferma e crea il contatto solo dopo il click. */
export async function sendDoubleOptIn(apiKey: string, input: DoiInput): Promise<void> {
  const res = await fetch(`${API}/contacts/doubleOptinConfirmation`, {
    method: 'POST',
    headers: headers(apiKey),
    body: JSON.stringify({
      email: input.email,
      attributes: input.attributes,
      includeListIds: [input.listId],
      templateId: input.templateId,
      redirectionUrl: input.redirectionUrl,
    }),
  });
  if (!res.ok) throw await brevoError('doi', res);
}

/** Email transazionale da modello (usata per rimandare il link personale a chi è già iscritto). */
export async function sendTemplateEmail(
  apiKey: string,
  to: { email: string; name?: string },
  templateId: number,
  params: Record<string, string>,
): Promise<void> {
  const res = await fetch(`${API}/smtp/email`, {
    method: 'POST',
    headers: headers(apiKey),
    body: JSON.stringify({ to: [to], templateId, params }),
  });
  if (!res.ok) throw await brevoError('email', res);
}

/** Iscritti confermati nella lista (Brevo aggiunge alla lista solo dopo il double opt-in). */
export async function countListContacts(apiKey: string, listId: number): Promise<number> {
  const res = await fetch(`${API}/contacts/lists/${listId}`, { headers: headers(apiKey) });
  if (!res.ok) throw await brevoError('list', res);
  const data = (await res.json()) as { uniqueSubscribers?: number; totalSubscribers?: number };
  return Number(data.uniqueSubscribers ?? data.totalSubscribers ?? 0);
}

/** Contatti confermati nella lista che si sono iscritti con un certo codice amico. */
export async function countReferrals(apiKey: string, listId: number, code: string): Promise<number> {
  const q = new URLSearchParams({ limit: '1', offset: '0', listIds: String(listId), filter: `equals(REFERRED_BY,"${code}")` });
  const res = await fetch(`${API}/contacts?${q}`, { headers: headers(apiKey) });
  if (!res.ok) throw await brevoError('referrals', res);
  const data = (await res.json()) as { count?: number };
  return Number(data.count ?? 0);
}
