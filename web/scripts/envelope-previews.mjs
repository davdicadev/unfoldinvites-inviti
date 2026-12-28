// Anteprime delle buste per "Si comincia" (D4-Inizia): una foto della busta chiusa di ogni
// invito, presa dalla sua demo nel browser. Le immagini vanno nel repository, in
// packages/templates/<cartella>/assets/preview/busta.webp, e arrivano nell'app con gli
// altri file del template. Da rifare quando cambia l'apertura di un template:
//   npm run templates:previews
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { renderDocument, templates } from "@unfold/templates";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.resolve(here, "../public");
const pkgRoot = path.dirname(fileURLToPath(import.meta.resolve("@unfold/templates")));
const manifest = JSON.parse(readFileSync(path.join(pub, "t/manifest.json"), "utf8"));
const tmp = path.join(pub, "_anteprime");

// Stesse proporzioni della card (150×210).
const VIEWPORT = { width: 390, height: 546 };

rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const browser = await chromium.launch();
try {
  for (const t of Object.values(templates).filter((x) => x.product === "invitation")) {
    const base = `/t/${t.id}/${manifest[t.id]}/`;
    writeFileSync(path.join(tmp, `${t.id}.html`), renderDocument({ template: t, content: t.demo, lang: "it", assetBase: base }));
    const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1.6, reducedMotion: "reduce" });
    // Un piccolo server statico sopra public/: i moduli ES non si caricano da file://.
    await page.route("http://anteprime.local/**", async (route) => {
      const file = path.join(pub, decodeURIComponent(new URL(route.request().url()).pathname));
      if (!file.startsWith(pub)) return route.abort();
      try {
        const body = readFileSync(file);
        const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" }[path.extname(file)] ?? "application/octet-stream";
        await route.fulfill({ body, contentType: type });
      } catch {
        await route.fulfill({ status: 404, body: "" });
      }
    });
    await page.goto(`http://anteprime.local/_anteprime/${t.id}.html`);
    await page.waitForFunction(() => document.documentElement.classList.contains("is-ready"));
    await page.evaluate(() => document.fonts.ready);
    // Le texture della busta (Madreperla aspetta il precaricamento: data-ready).
    // Le immagini della busta: Madreperla segna il precaricamento con data-ready, gli altri no.
    await page.waitForFunction(() => !document.querySelector(".env") || document.querySelector(".env[data-ready]"), null, { timeout: 5000 }).catch(() => {});
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
    const png = await page.screenshot({ type: "png" });
    const dir = path.join(pkgRoot, t.dir ?? t.id, "assets", "preview");
    mkdirSync(dir, { recursive: true });
    const out = path.join(dir, "busta.webp");
    await sharp(png).webp({ quality: 78 }).toFile(out);
    console.log(`${t.id} → ${path.relative(process.cwd(), out)}`);
    await page.close();
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
