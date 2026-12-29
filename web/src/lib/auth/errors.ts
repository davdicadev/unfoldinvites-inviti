/** Chiavi dei messaggi di errore dell'accesso (messages/*.json → login.errors). */
export type LoginErrorKey = "emailInvalid" | "codeIncomplete" | "codeInvalid" | "tooMany" | "wait" | "network" | "generic" | "captcha";

type AuthLikeError = { code?: string; status?: number; message?: string; name?: string } | null | undefined;

/** Traduce un errore di Supabase Auth in un messaggio per gli sposi (senza rivelare dettagli tecnici). */
export function loginErrorKey(error: AuthLikeError): LoginErrorKey {
  if (!error) return "generic";
  const code = error.code ?? "";
  if (code === "otp_expired" || code === "otp_disabled" || code === "invalid_credentials") return "codeInvalid";
  if (code === "email_address_invalid" || code === "validation_failed") return "emailInvalid";
  if (code === "captcha_failed") return "captcha";
  if (code === "over_email_send_rate_limit") return "wait";
  if (code === "over_request_rate_limit" || error.status === 429) return "tooMany";
  // Rete assente: nessuna risposta dal server (status 0 o mancante). Un 5xx è un errore generico.
  if (error.name === "AuthRetryableFetchError" && !error.status) return "network";
  if (error.status === 0) return "network";
  if (error.status === 403 || error.status === 401) return "codeInvalid";
  return "generic";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isPlausibleEmail(value: string): boolean {
  return value.length <= 254 && EMAIL_RE.test(value);
}
