import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "./index.js";

const INV = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";

/** R2 finto: get con body/json/writeHttpMetadata come il binding vero. */
function fakeR2(files) {
  return {
    async get(key) {
      if (!(key in files)) return null;
      const { body, type = "application/octet-stream" } = typeof files[key] === "string" ? { body: files[key] } : files[key];
      return {
        body,
        httpEtag: `"${key}"`,
        json: async () => JSON.parse(body),
        writeHttpMetadata: (h) => h.set("Content-Type", type),
      };
    },
  };
}

function env(files) {
  const app = [];
  return {
    app,
    INVITI: fakeR2(files),
    APP: { fetch: async (req) => (app.push(new URL(req.url).pathname), new Response("app", { status: 200 })) },
  };
}

const files = {
  "s/giulia-e-marco.json": JSON.stringify({ invitation: INV, version: "v2", languages: ["it", "en"], expiresAt: "2099-01-01T00:00:00Z" }),
  "s/vecchio-indirizzo.json": JSON.stringify({ redirect: "giulia-e-marco" }),
  "s/scaduto.json": JSON.stringify({ invitation: INV, version: "v1", languages: ["it"], expiresAt: "2020-01-01T00:00:00Z" }),
  [`i/${INV}/v2/index.html`]: "<html>italiano</html>",
  [`i/${INV}/v2/en.html`]: "<html>english</html>",
  [`i/${INV}/v1/closing.html`]: "<html>grazie</html>",
  "t/madreperla/v1-abc/styles/main.css": { body: "body{}", type: "text/css" },
  "t/madreperla/v1-abc/.complete": "",
};

const get = (path, e, init) => handle(new Request(`https://staging.unfoldinvites.com${path}`, init), e);

test("invito nella lingua principale, con le intestazioni di sicurezza", async () => {
  const res = await get("/giulia-e-marco", env(files));
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "<html>italiano</html>");
  assert.equal(res.headers.get("X-Robots-Tag"), "noindex, nofollow");
  assert.match(res.headers.get("Content-Security-Policy"), /script-src 'self'/);
  assert.equal(res.headers.get("X-Frame-Options"), "DENY");
  assert.equal(res.headers.get("Cache-Control"), "no-cache");
});

test("altre lingue, lingua principale e lingue assenti", async () => {
  assert.equal(await (await get("/giulia-e-marco/en", env(files))).text(), "<html>english</html>");
  const main = await get("/giulia-e-marco/it?x=1", env(files));
  assert.equal(main.status, 301);
  assert.equal(main.headers.get("Location"), "/giulia-e-marco?x=1");
  assert.equal((await get("/giulia-e-marco/fr", env(files))).status, 404);
});

test("vecchio indirizzo: redirect al nuovo, anche con la lingua", async () => {
  const res = await get("/vecchio-indirizzo/en", env(files));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("Location"), "/giulia-e-marco/en");
});

test("dopo la scadenza solo la pagina di chiusura", async () => {
  const res = await get("/scaduto", env(files));
  assert.equal(res.status, 410);
  assert.equal(await res.text(), "<html>grazie</html>");
});

test("barra finale tolta", async () => {
  const res = await get("/giulia-e-marco/", env(files));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("Location"), "/giulia-e-marco");
});

test("file pubblici: solo t/, p/, m/, immutabili", async () => {
  const css = await get("/_u/t/madreperla/v1-abc/styles/main.css", env(files));
  assert.equal(css.status, 200);
  assert.equal(css.headers.get("Content-Type"), "text/css");
  assert.match(css.headers.get("Cache-Control"), /immutable/);
  for (const path of ["/_u/s/giulia-e-marco.json", `/_u/i/${INV}/v2/index.html`, "/_u/t/madreperla/v1-abc/.complete", "/_u/t/../s/x.json", "/_u/t/nonce.css"]) {
    assert.equal((await get(path, env(files))).status, 404, path);
  }
  assert.equal((await get("/_u/t/madreperla/v1-abc/styles/main.css", env(files), { method: "POST" })).status, 405);
});

test("il resto va all'app: percorsi dell'app, home, indirizzi senza invito, POST", async () => {
  const e = env(files);
  for (const path of ["/", "/app/accesso", "/api/x", "/_next/static/a.js", "/t/madreperla/x.css", "/favicon.ico", "/nessun-invito"]) {
    assert.equal(await (await get(path, e)).text(), "app", path);
  }
  await get("/giulia-e-marco", e, { method: "POST" });
  assert.deepEqual(e.app, ["/", "/app/accesso", "/api/x", "/_next/static/a.js", "/t/madreperla/x.css", "/favicon.ico", "/nessun-invito", "/giulia-e-marco"]);
});

test("due segmenti senza invito: pagina Invito non trovato", async () => {
  const res = await get("/nessun-invito/en", env(files));
  assert.equal(res.status, 404);
  assert.match(await res.text(), /Invito non trovato/);
});
