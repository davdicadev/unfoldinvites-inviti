// Inviti pubblicati nei test: li serve il codice vero del Worker (workers/inviti) con R2 letto dal
// disco e D1 su SQLite. L'app è "spenta": se una richiesta le arrivasse, risponderebbe 503.
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { handle } from "../../../workers/inviti/src/index.js";
import { fakeD1 } from "../../../workers/inviti/test/d1.js";
import { BASE, signIn, sql } from "./helpers.mjs";

export const STORE = process.env.PUBLISH_DIR ?? path.resolve(import.meta.dirname, "../../.published");
const TYPES = { css: "text/css", js: "text/javascript", webp: "image/webp", svg: "image/svg+xml", woff2: "font/woff2", mp3: "audio/mpeg", json: "application/json" };
export const rand = () => Math.random().toString(36).slice(2, 8);

/** Il Worker degli inviti su http://localhost:<port>. */
export async function serveInvites(port) {
  const origin = `http://localhost:${port}`;
  await mkdir(STORE, { recursive: true });
  const db = fakeD1(path.join(STORE, "rsvp.sqlite"));
  const env = {
    RSVP: db,
    RATE_SECRET: "e2e",
    INVITI: {
      async get(key) {
        const body = await readFile(path.join(STORE, key)).catch(() => null);
        return body && { body, text: async () => body.toString(), httpEtag: `"${key}"`, json: async () => JSON.parse(body.toString()), writeHttpMetadata: (h) => h.set("Content-Type", TYPES[key.split(".").pop()] ?? "application/octet-stream") };
      },
    },
    APP: { fetch: async (r) => new Response(`app: ${new URL(r.url).pathname}`, { status: 503 }) },
  };
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const r = await handle(new Request(origin + req.url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }), env);
    const headers = Object.fromEntries(r.headers);
    // In locale niente https: la pagina non deve cercarlo.
    if (headers["content-security-policy"]) headers["content-security-policy"] = headers["content-security-policy"].replace("; upgrade-insecure-requests", "");
    // Il cookie del PIN è Secure: in locale non c'è https.
    if (headers["set-cookie"]) headers["set-cookie"] = headers["set-cookie"].replace("; Secure", "");
    res.writeHead(r.status, headers).end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise((resolve, reject) => server.once("error", reject).listen(port, resolve));
  return { origin, db, close: () => (server.close(), server.closeAllConnections()) };
}

/** Un invito pubblicato, con la festa di `days` giorni (null: Essential, un giorno). */
export async function publishInvite(page, envelope, days) {
  await signIn(page, `rsvp-${Date.now()}-${rand()}@unfold.test`, "/app/inizia");
  await page.evaluate(() => localStorage.clear());
  await page.getByRole("radio", { name: new RegExp(envelope) }).click();
  await page.getByLabel("Primo nome").fill("Nora");
  await page.getByLabel("Secondo nome").fill("Elia");
  await page.getByLabel("Il giorno del sì").fill("2027-10-02");
  await page.getByLabel("Dove").fill("Spoleto");
  await page.getByRole("radio", { name: days ? /^Complete/ : /^Essential/ }).click();
  if (days) await page.getByRole("radio", { name: days }).first().click();
  await page.getByRole("button", { name: /Crea la bozza, gratis/ }).click();
  await page.waitForURL(/\/modifica\/giorni$/);
  const id = page.url().match(/inviti\/([0-9a-f-]{36})/)[1];
  const slug = `nora-elia-${rand()}`;
  sql(`update invitations set slug = '${slug}', unlocked_at = now() where id = '${id}'`);
  await page.goto(`${BASE}/app/inviti/${id}/pubblica`);
  await page.getByRole("button", { name: "Pubblica il nostro invito" }).click();
  await page.waitForURL(`${BASE}/app/inviti/${id}/pubblicato`);
  return { id, slug };
}
