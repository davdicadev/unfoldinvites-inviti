/** Cambio busta gratis per 7 giorni dalla prima pubblicazione (stessa regola di change_envelope). */
export const ENVELOPE_DAYS = 7;

export function envelopeUntil(publishedAt: string | null): Date | null {
  return publishedAt ? new Date(Date.parse(publishedAt) + ENVELOPE_DAYS * 86_400_000) : null;
}

export function canChangeEnvelope(publishedAt: string | null, now = Date.now()): boolean {
  const until = envelopeUntil(publishedAt);
  return !until || until.getTime() >= now;
}
