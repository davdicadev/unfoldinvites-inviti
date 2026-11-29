import "server-only";

/** Collegamento con il Worker degli inviti (API interna protetta da PUBLISH_SECRET). */
function config() {
  const url = process.env.INVITES_API_URL;
  const secret = process.env.PUBLISH_SECRET;
  if (!url || !secret || secret.length < 32) throw new Error("Pubblicazione non configurata (INVITES_API_URL, PUBLISH_SECRET)");
  return { url: url.replace(/\/$/, ""), secret };
}

async function call(path: string, init: RequestInit): Promise<Response> {
  const { url, secret } = config();
  const res = await fetch(`${url}/_internal${path}`, { ...init, cache: "no-store", headers: { ...(init.headers ?? {}), Authorization: `Bearer ${secret}` } });
  if (!res.ok && !(init.method === "HEAD" && res.status === 404)) {
    throw new Error(`Worker ${path}: ${res.status} ${await res.text().catch(() => "")}`);
  }
  return res;
}

export async function putObject(key: string, body: BodyInit, contentType: string): Promise<void> {
  await call(`/object?key=${encodeURIComponent(key)}`, { method: "PUT", body, headers: { "Content-Type": contentType } });
}

export async function hasObject(key: string): Promise<boolean> {
  return (await call(`/object?key=${encodeURIComponent(key)}`, { method: "HEAD" })).status === 200;
}

export async function deletePrefix(prefix: string): Promise<void> {
  await call(`/prefix?p=${encodeURIComponent(prefix)}`, { method: "DELETE" });
}

export type ActivatePayload = {
  id: string;
  slug: string;
  oldSlugs: string[];
  expiresAt: string;
  lang: string;
  version: number;
  pin: { hash: string; salt: string } | null;
};

export async function activate(payload: ActivatePayload): Promise<void> {
  await call("/activate", { method: "POST", body: JSON.stringify(payload), headers: { "Content-Type": "application/json" } });
}

/** Indirizzo pubblico degli inviti (in produzione https://unfoldinvites.com). */
export function invitesBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_INVITES_BASE_URL ?? "http://localhost:8787").replace(/\/$/, "");
}
