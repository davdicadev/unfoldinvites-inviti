// Utilità dei test: server statico, browser, contenuti di prova.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch as launchBrowser } from '../tools/browser.mjs';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const OUT = join(ROOT, 'tests', 'output');
const TMP = join(ROOT, 'tests', '.tmp');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.txt': 'text/plain',
};

/** Server statico sulla cartella del progetto. Restituisce { url, close, bytes }. */
export async function serve() {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    const file = join(ROOT, path.endsWith('/') ? `${path}index.html` : path);
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Content-Length': data.length });
      res.end(data);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  return { url: `http://127.0.0.1:${port}/`, close: () => new Promise((r) => server.close(r)) };
}

export const launch = launchBrowser;

/** Pagina 390×844 che raccoglie gli errori JS. */
export async function newPage(browser, options = {}) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ...options });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  return page;
}

export async function baseContent() {
  return JSON.parse(await readFile(join(ROOT, 'src', 'content.json'), 'utf8'));
}

/** Scrive un content.json di prova e restituisce il percorso da passare a ?content= */
export async function fixture(name, mutate) {
  const c = await baseContent();
  const out = (await mutate(c)) ?? c;
  await mkdir(TMP, { recursive: true });
  await writeFile(join(TMP, `${name}.json`), JSON.stringify(out));
  return `tests/.tmp/${name}.json`;
}

export async function ready(page) {
  await page.waitForSelector('main#invito section');
  await page.evaluate(() => document.fonts.ready);
}

/** Rende subito visibili gli elementi della comparsa allo scorrere (per gli screenshot). */
export async function showAll(page) {
  await page.addStyleTag({ content: '[data-reveal]{opacity:1!important;transform:none!important}' });
}

export async function ensureOut() {
  await mkdir(OUT, { recursive: true });
  return OUT;
}
