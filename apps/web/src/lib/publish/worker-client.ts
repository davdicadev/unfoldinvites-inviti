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
  rsvp: import("./rsvp").RsvpConfig | null;
};

export type RsvpResponse = {
  id: string;
  name: string;
  days: Record<string, boolean>;
  attending: boolean;
  companions: number;
  allergies: string | null;
  notes: string | null;
  lang: string;
  late: boolean;
  createdAt: string;
  updatedAt: string;
};

/** Risposte degli ospiti di un invito (D1 del Worker). Il controllo del proprietario lo fa chi chiama. */
export async function listRsvp(invitationId: string): Promise<RsvpResponse[]> {
  const res = await call(`/rsvp?invitation=${encodeURIComponent(invitationId)}`, { method: "GET" });
  const body = (await res.json()) as { responses: Record<string, unknown>[] };
  return body.responses.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    days: JSON.parse(String(r.days)) as Record<string, boolean>,
    attending: r.attending === 1,
    companions: Number(r.companions),
    allergies: (r.allergies as string | null) ?? null,
    notes: (r.notes as string | null) ?? null,
    lang: String(r.lang),
    late: r.late === 1,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export async function deleteRsvp(invitationId: string, responseId: string): Promise<boolean> {
  const res = await call(`/rsvp?invitation=${encodeURIComponent(invitationId)}&id=${encodeURIComponent(responseId)}`, { method: "DELETE" });
  return ((await res.json()) as { ok: boolean }).ok;
}

export async function activate(payload: ActivatePayload): Promise<void> {
  await call("/activate", { method: "POST", body: JSON.stringify(payload), headers: { "Content-Type": "application/json" } });
}

/** Toglie un invito da R2 (pagine, foto, link) e cancella le sue risposte. */
export async function unpublish(id: string, slugs: string[]): Promise<void> {
  await call("/unpublish", { method: "POST", body: JSON.stringify({ id, slugs }), headers: { "Content-Type": "application/json" } });
}

/** Invito ritirato dall'admin (o rimesso online). */
export async function setSuspended(id: string, suspended: boolean): Promise<void> {
  await call("/suspend", { method: "POST", body: JSON.stringify({ id, suspended }), headers: { "Content-Type": "application/json" } });
}

/** Indirizzo pubblico degli inviti (in produzione https://unfoldinvites.com). */
export function invitesBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_INVITES_BASE_URL ?? "http://localhost:8787").replace(/\/$/, "");
}
