const API = 'https://api.brevo.com/v3';

export class BrevoError extends Error {
  constructor(public step: string, public status: number) {
    super(`brevo_${step}_${status}`);
  }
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
  if (!res.ok) throw new BrevoError('get', res.status);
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
  if (!res.ok) throw new BrevoError('doi', res.status);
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
  if (!res.ok) throw new BrevoError('email', res.status);
}
