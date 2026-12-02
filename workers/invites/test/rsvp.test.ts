import { beforeEach, describe, expect, it, vi } from "vitest";
import worker, { type Env } from "../src/index";
import { purgeExpired } from "../src/purge";
import { todayInRome, validateRsvp, type RsvpConfig, type RsvpInput } from "../src/rsvp";
import { MemoryD1 } from "./d1mock";
import { MemoryR2 } from "./r2mock";

const SECRET = "s".repeat(40);
const ID = "aaaaaaaa-0000-4000-8000-000000000001";
const future = new Date(Date.now() + 86400000 * 300).toISOString();
const cfg: RsvpConfig = {
  enabled: true, deadline: "2099-01-01", maxCompanions: 3,
  days: [{ id: "d1", date: "2099-06-11" }, { id: "d2", date: "2099-06-12" }],
  deleteAfter: new Date(Date.now() + 86400000 * 400).toISOString(),
};

let env: Env & { SITES: MemoryR2; RSVP: MemoryD1 };
const call = (path: string, init?: RequestInit) => worker.fetch(new Request(`https://unfoldinvites.com${path}`, init), env as unknown as Env);
const api = (path: string, init: RequestInit = {}) => call(`/_internal${path}`, { ...init, headers: { Authorization: `Bearer ${SECRET}`, ...(init.headers ?? {}) } });
const answer = (body: object, headers: Record<string, string> = {}) =>
  call(`/r/${ID}`, { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://unfoldinvites.com", ...headers }, body: JSON.stringify(body) });
const ok: RsvpInput = { name: "Francesca Rinaldi", days: { d1: true, d2: true }, companions: 1, allergies: "", allergiesConsent: false, notes: "Che bello!", lang: "it" };

async function publish(rsvp: RsvpConfig | null = cfg, extra: object = {}) {
  await api(`/object?key=sites/${ID}/index.html`, { method: "PUT", body: "<h1>x</h1>", headers: { "Content-Type": "text/html" } });
  return api("/activate", { method: "POST", body: JSON.stringify({ id: ID, slug: "giulia-e-marco", oldSlugs: [], expiresAt: future, lang: "it", version: 1, pin: null, rsvp, ...extra }) });
}

beforeEach(async () => {
  env = { SITES: new MemoryR2(), RSVP: new MemoryD1(), ORIGIN: "", PUBLISH_SECRET: SECRET, PIN_SECRET: "p".repeat(40) } as never;
  await publish();
});

describe("validazione", () => {
  it("serve una risposta per ogni giorno", () => {
    expect(validateRsvp({ ...ok, days: { d1: true } }, cfg)).toEqual({ error: "days" });
    expect(validateRsvp({ ...ok, days: { d1: true, d2: false, d3: true } }, cfg)).toEqual({ error: "days" });
    expect(validateRsvp({ ...ok, days: { d1: "sì", d2: true } }, cfg)).toEqual({ error: "days" });
  });
  it("le allergie servono il consenso", () => {
    expect(validateRsvp({ ...ok, allergies: "Celiachia" }, cfg)).toEqual({ error: "consent" });
    expect(validateRsvp({ ...ok, allergies: "Celiachia", allergiesConsent: true }, cfg)).toMatchObject({ allergies: "Celiachia" });
  });
  it("chi non viene non ha accompagnatori né allergie", () => {
    const v = validateRsvp({ ...ok, days: { d1: false, d2: false }, companions: 2, allergies: "Glutine", allergiesConsent: true }, cfg);
    expect(v).toMatchObject({ attending: false, companions: 0, allergies: null });
  });
  it("accompagnatori entro il massimo, nome di almeno 2 lettere", () => {
    expect(validateRsvp({ ...ok, companions: 4 }, cfg)).toEqual({ error: "companions" });
    expect(validateRsvp({ ...ok, name: " A " }, cfg)).toEqual({ error: "name" });
  });
});

describe("invio", () => {
  it("salva la risposta e restituisce il codice per modificarla", async () => {
    const r = await answer(ok);
    expect(r.status).toBe(201);
    const body = (await r.json()) as { id: string; token: string; late: boolean };
    expect(body.token).toMatch(/^[0-9a-f]{64}$/);
    expect(body.late).toBe(false);
    const list = (await (await api(`/rsvp?invitation=${ID}`)).json()) as { responses: { name: string; days: string; edit_token_hash?: string }[] };
    expect(list.responses).toHaveLength(1);
    expect(list.responses[0].name).toBe("Francesca Rinaldi");
    expect(JSON.parse(list.responses[0].days)).toEqual({ d1: true, d2: true });
    expect(list.responses[0].edit_token_hash).toBeUndefined();
  });
  it("si modifica solo con il codice giusto", async () => {
    const { id, token } = (await (await answer(ok)).json()) as { id: string; token: string };
    expect((await answer({ ...ok, days: { d1: false, d2: true }, editId: id, editToken: "0".repeat(64) })).status).toBe(403);
    expect((await answer({ ...ok, days: { d1: false, d2: true }, editId: id, editToken: token })).status).toBe(200);
    const list = (await (await api(`/rsvp?invitation=${ID}`)).json()) as { responses: { days: string }[] };
    expect(list.responses).toHaveLength(1);
    expect(JSON.parse(list.responses[0].days)).toEqual({ d1: false, d2: true });
  });
  it("dopo la data indicata la risposta arriva ma è segnata in ritardo", async () => {
    await publish({ ...cfg, deadline: "2000-01-01" });
    const body = (await (await answer(ok)).json()) as { late: boolean };
    expect(body.late).toBe(true);
  });
  it("niente invii da altri siti, niente moduli non JSON", async () => {
    expect((await answer(ok, { Origin: "https://altro.example" })).status).toBe(403);
    expect((await call(`/r/${ID}`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "x" })).status).toBe(415);
  });
  it("Essential (RSVP non incluso): nessuna risposta", async () => {
    await publish(null);
    expect((await answer(ok)).status).toBe(404);
  });
  it("limite di invii per indirizzo", async () => {
    for (let i = 0; i < 20; i++) expect((await answer({ ...ok, name: `Ospite ${i}` }, { "CF-Connecting-IP": "1.2.3.4" })).status).toBe(201);
    expect((await answer(ok, { "CF-Connecting-IP": "1.2.3.4" })).status).toBe(429);
    expect((await answer(ok, { "CF-Connecting-IP": "5.6.7.8" })).status).toBe(201);
  });
  it("con il PIN serve averlo inserito", async () => {
    await publish(cfg, { pin: { salt: "00", hash: "x".repeat(64) } });
    expect((await answer(ok)).status).toBe(401);
  });
});

describe("area clienti e pulizia", () => {
  it("la coppia elimina una risposta", async () => {
    const { id } = (await (await answer(ok)).json()) as { id: string };
    expect(await (await api(`/rsvp?invitation=${ID}&id=${id}`, { method: "DELETE" })).json()).toEqual({ ok: true });
    expect(((await (await api(`/rsvp?invitation=${ID}`)).json()) as { responses: unknown[] }).responses).toHaveLength(0);
  });
  it("90 giorni dopo la festa le risposte si cancellano, l'invito resta", async () => {
    await answer(ok);
    await publish({ ...cfg, deleteAfter: new Date(Date.now() - 1000).toISOString() });
    await purgeExpired(env as unknown as Env);
    expect(((await (await api(`/rsvp?invitation=${ID}`)).json()) as { responses: unknown[] }).responses).toHaveLength(0);
    expect((await call("/giulia-e-marco")).status).toBe(200);
  });
  it("oggi è calcolato sull'ora italiana", () => {
    expect(todayInRome(new Date("2027-06-11T22:30:00Z"))).toBe("2027-06-12");
  });
});

void vi;

describe("verifica anti-bot (Turnstile)", () => {
  it("con la chiave segreta serve un token valido", async () => {
    env.TURNSTILE_SECRET = "t".repeat(30);
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      const token = (init?.body as FormData).get("response");
      return new Response(JSON.stringify({ success: token === "buono" }), { headers: { "Content-Type": "application/json" } });
    });
    expect((await answer(ok)).status).toBe(403);
    expect((await answer({ ...ok, turnstile: "falso" })).status).toBe(403);
    expect((await answer({ ...ok, turnstile: "buono" })).status).toBe(201);
    expect(String(spy.mock.calls[0][0])).toContain("challenges.cloudflare.com/turnstile/v0/siteverify");
  });
  it("senza chiave (in locale) non si verifica", async () => {
    expect((await answer(ok)).status).toBe(201);
  });
  it("la pagina dell'invito permette lo script di Turnstile", async () => {
    const csp = (await call("/giulia-e-marco")).headers.get("Content-Security-Policy")!;
    expect(csp).toContain("script-src 'self' https://challenges.cloudflare.com");
    expect(csp).toContain("frame-src https://challenges.cloudflare.com");
  });
});
