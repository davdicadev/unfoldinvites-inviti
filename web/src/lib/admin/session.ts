/** La verifica in due passaggi del backoffice vale 8 ore (stessa regola di private.is_admin nel database). */
const HOURS = 8;
type Claims = { aal?: string; amr?: unknown };

export function secondFactorUntil(claims: Claims): number | null {
  if (claims.aal !== "aal2" || !Array.isArray(claims.amr)) return null;
  const at = claims.amr
    .filter((a): a is { method: string; timestamp: number } => ["totp", "webauthn", "mfa/webauthn"].includes((a as { method?: string })?.method ?? ""))
    .reduce((max, a) => Math.max(max, a.timestamp), 0);
  return at ? (at + HOURS * 3600) * 1000 : null;
}

export const secondFactorValid = (claims: Claims, now = Date.now()) => (secondFactorUntil(claims) ?? 0) > now;
