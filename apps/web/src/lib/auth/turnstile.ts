import "server-only";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Verifica anti-bot Cloudflare Turnstile.
 * In produzione, senza chiave segreta, rifiuta sempre (fail closed).
 * In locale e nei test, senza chiave, lascia passare: il widget non viene mostrato.
 */
export async function verifyTurnstile(token: string | null, ip: string | null, opts?: { secret?: string; production?: boolean; fetcher?: typeof fetch }): Promise<boolean> {
  const secret = opts?.secret ?? process.env.TURNSTILE_SECRET_KEY;
  const production = opts?.production ?? (process.env.NODE_ENV === "production" && process.env.UNFOLD_ENV !== "local");
  if (!secret) return !production;
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await (opts?.fetcher ?? fetch)(VERIFY_URL, { method: "POST", body, cache: "no-store" });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
