import { beforeEach, describe, expect, it, vi } from "vitest";
import worker, { type Env } from "../src/index";
import { hashPin } from "../src/pin";
import { purgeExpired } from "../src/purge";
import { MemoryD1 } from "./d1mock";
import { MemoryR2 } from "./r2mock";

const SECRET = "s".repeat(40);
const ID = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "bbbbbbbb-0000-4000-8000-000000000002";
const PHOTO = "cccccccc-0000-4000-8000-000000000003.webp";
const future = new Date(Date.now() + 86400000 * 30).toISOString();
const past = new Date(Date.now() - 1000).toISOString();

let env: Env & { SITES: MemoryR2 };
const call = (path: string, init?: RequestInit) => worker.fetch(new Request(`https://unfoldinvites.com${path}`, init), env as unknown as Env);
const api = (path: string, init: RequestInit = {}) =>
  call(`/_internal${path}`, { ...init, headers: { Authorization: `Bearer ${SECRET}`, ...(init.headers ?? {}) } });

async function publish(opts: { slug?: string; oldSlugs?: string[]; expiresAt?: string; pin?: string; id?: string } = {}) {
  const id = opts.id ?? ID;
  await api(`/object?key=sites/${id}/index.html`, { method: "PUT", body: "<h1>Giulia e Marco</h1>", headers: { "Content-Type": "text/html" } });
  await api(`/object?key=sites/${id}/closing.html`, { method: "PUT", body: "<h1>Grazie</h1>", headers: { "Content-Type": "text/html" } });
  await api(`/object?key=sites/${id}/media/${PHOTO}`, { method: "PUT", body: new Uint8Array([1, 2, 3]), headers: { "Content-Type": "image/webp" } });
  const pin = opts.pin ? { salt: "00112233445566778899aabbccddeeff", hash: await hashPin(opts.pin, "00112233445566778899aabbccddeeff") } : null;
  return api("/activate", {
    method: "POST",
    body: JSON.stringify({ id, slug: opts.slug ?? "giulia-e-marco", oldSlugs: opts.oldSlugs ?? [], expiresAt: opts.expiresAt ?? future, lang: "it", version: 1, pin }),
  });
}

beforeEach(() => {
  env = { SITES: new MemoryR2(), RSVP: new MemoryD1(), ORIGIN: "https://app.esempio.test", PUBLISH_SECRET: SECRET, PIN_SECRET: "p".repeat(40) } as never;
  vi.restoreAllMocks();
});

describe("API interna", () => {
  it("senza il segreto non si scrive nulla", async () => {
    expect((await call("/_internal/object?key=sites/x/index.html", { method: "PUT", body: "x" })).status).toBe(401);
    expect((await call("/_internal/activate", { method: "POST", headers: { Authorization: "Bearer sbagliato" } })).status).toBe(401);
  });
  it("solo chiavi ammesse", async () => {
    for (const key of ["slugs/x.json", "sites/../etc", `sites/${ID}/meta.json`, "altro/file.txt"]) {
      expect((await api(`/object?key=${encodeURIComponent(key)}`, { method: "PUT", body: "x" })).status).toBe(400);
    }
  });
  it("un link non può passare a un altro invito", async () => {
    await publish();
    expect((await publish({ id: OTHER })).status).toBe(409);
  });
  it("non si attiva un invito non caricato", async () => {
    const r = await api("/activate", { method: "POST", body: JSON.stringify({ id: OTHER, slug: "altro-link", oldSlugs: [], expiresAt: future, lang: "it", version: 1, pin: null }) });
    expect(r.status).toBe(409);
  });
});

describe("inviti", () => {
  it("serve l'invito con noindex e CSP", async () => {
    await publish();
    const r = await call("/giulia-e-marco");
    expect(r.status).toBe(200);
    expect(await r.text()).toContain("Giulia e Marco");
    expect(r.headers.get("X-Robots-Tag")).toContain("noindex");
    expect(r.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
  });
  it("il vecchio link rimanda al nuovo", async () => {
    await publish({ slug: "giulia-marco-2027", oldSlugs: ["giulia-e-marco"] });
    const r = await call("/giulia-e-marco");
    expect(r.status).toBe(301);
    expect(r.headers.get("Location")).toBe("https://unfoldinvites.com/giulia-marco-2027");
  });
  it("dopo la scadenza: pagina di chiusura e niente foto", async () => {
    await publish({ expiresAt: past });
    expect(await (await call("/giulia-e-marco")).text()).toContain("Grazie");
    expect((await call(`/m/${ID}/${PHOTO}`)).status).toBe(404);
  });
  it("le foto si vedono finché l'invito è online", async () => {
    await publish();
    const r = await call(`/m/${ID}/${PHOTO}`);
    expect(r.status).toBe(200);
    expect(r.headers.get("Content-Type")).toBe("image/webp");
  });
  it("i percorsi che non sono inviti vanno alla piattaforma", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("piattaforma"));
    await call("/accedi?next=%2Farea");
    await call("/_next/static/x.js");
    expect(spy.mock.calls.map((c) => String(c[0]))).toEqual(["https://app.esempio.test/accedi?next=%2Farea", "https://app.esempio.test/_next/static/x.js"]);
  });
});

describe("PIN", () => {
  it("senza PIN la pagina chiede il PIN e le foto non si vedono", async () => {
    await publish({ pin: "1206" });
    const r = await call("/giulia-e-marco");
    expect(r.status).toBe(401);
    const html = await r.text();
    expect(html).toContain('action="/giulia-e-marco/pin"');
    expect(html).not.toContain("Giulia e Marco");
    expect((await call(`/m/${ID}/${PHOTO}`)).status).toBe(404);
  });
  it("PIN sbagliato: niente cookie", async () => {
    await publish({ pin: "1206" });
    const r = await call("/giulia-e-marco/pin", { method: "POST", body: new URLSearchParams({ pin: "0000" }) });
    expect(r.status).toBe(401);
    expect(r.headers.get("Set-Cookie")).toBeNull();
  });
  it("PIN giusto: cookie, poi l'invito si apre", async () => {
    await publish({ pin: "1206" });
    const r = await call("/giulia-e-marco/pin", { method: "POST", body: new URLSearchParams({ pin: "1206" }) });
    expect(r.status).toBe(303);
    const cookie = r.headers.get("Set-Cookie")!.split(";")[0];
    expect(r.headers.get("Set-Cookie")).toContain("HttpOnly");
    const page = await call("/giulia-e-marco", { headers: { Cookie: cookie } });
    expect(page.status).toBe(200);
    expect((await call(`/m/${ID}/${PHOTO}`, { headers: { Cookie: cookie } })).status).toBe(200);
    // Cambiando PIN, il vecchio cookie non vale più.
    await publish({ pin: "4321" });
    expect((await call("/giulia-e-marco", { headers: { Cookie: cookie } })).status).toBe(401);
  });
});

describe("pulizia notturna", () => {
  it("toglie invito e foto degli inviti scaduti, lascia la chiusura", async () => {
    await publish({ expiresAt: past });
    await publish({ id: OTHER, slug: "anna-e-luca" });
    expect(await purgeExpired(env as unknown as Env)).toBe(1);
    const keys = [...env.SITES.store.keys()];
    expect(keys).not.toContain(`sites/${ID}/index.html`);
    expect(keys).not.toContain(`sites/${ID}/media/${PHOTO}`);
    expect(keys).toContain(`sites/${ID}/closing.html`);
    expect(keys).toContain(`sites/${OTHER}/index.html`);
    expect(await purgeExpired(env as unknown as Env)).toBe(0);
  });
});

describe("lingue", () => {
  it("?lang=en serve la pagina inglese, una lingua non prevista la principale", async () => {
    await publish();
    await api(`/object?key=sites/${ID}/index.en.html`, { method: "PUT", body: "<h1>Giulia and Marco</h1>", headers: { "Content-Type": "text/html" } });
    expect(await (await call("/giulia-e-marco?lang=en")).text()).toContain("Giulia and Marco");
    expect(await (await call("/giulia-e-marco?lang=fr")).text()).toContain("Giulia e Marco");
    expect(await (await call("/giulia-e-marco?lang=../x")).text()).toContain("Giulia e Marco");
  });
});

describe("file dei template", () => {
  it("si caricano e si servono solo con l'impronta del contenuto, e restano in cache per sempre", async () => {
    expect((await api("/object?key=templates/madreperla/v2/main.js", { method: "PUT", body: "x" })).status).toBe(400);
    expect((await api("/object?key=templates/madreperla/v2-0123456789/main.js", { method: "PUT", body: "ok", headers: { "Content-Type": "text/javascript" } })).status).toBe(200);
    const r = await call("/t/madreperla/v2-0123456789/main.js");
    expect(r.status).toBe(200);
    expect(r.headers.get("Cache-Control")).toContain("immutable");
    expect((await call("/t/madreperla/v2/main.js")).status).toBe(404);
  });
});

describe("invito ritirato dall'admin", () => {
  it("non si vede, niente foto né risposte; poi torna online", async () => {
    await publish();
    expect((await api("/suspend", { method: "POST", body: JSON.stringify({ id: ID, suspended: true }) })).status).toBe(200);
    const page = await call("/giulia-e-marco");
    expect(page.status).toBe(410);
    const html = await page.text();
    expect(html).toContain("Questo invito non è disponibile");
    expect(html).not.toContain("Giulia");
    expect((await call(`/m/${ID}/${PHOTO}`)).status).toBe(404);
    expect((await call(`/r/${ID}`, { method: "POST", body: "{}" })).status).toBe(404);

    await api("/suspend", { method: "POST", body: JSON.stringify({ id: ID, suspended: false }) });
    expect((await call("/giulia-e-marco")).status).toBe(200);
  });
  it("serve il segreto e un invito esistente", async () => {
    expect((await call("/_internal/suspend", { method: "POST", body: JSON.stringify({ id: ID, suspended: true }) })).status).toBe(401);
    expect((await api("/suspend", { method: "POST", body: JSON.stringify({ id: OTHER, suspended: true }) })).status).toBe(404);
  });
});
