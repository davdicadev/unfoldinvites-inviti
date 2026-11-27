// Screenshot a 390×844 della busta e di ogni sezione.
// Uso: node tools/screens.mjs [url] [cartella]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync } from 'node:fs';

const base = process.argv[2] || 'http://localhost:8080/';
const out = process.argv[3] || 'screens';
const scale = Number(process.env.SCALE || 1);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: scale });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

await page.goto(base, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: `${out}/00-busta.png` });

await page.goto(base + (base.includes('?') ? '&' : '?') + 'open=1', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.addStyleTag({ content: '[data-reveal]{opacity:1!important;transform:none!important}' });
const ids = await page.$$eval('main > section', (els) => els.map((e) => e.id));
let i = 1;
for (const id of ids) {
  const el = page.locator(`#${id}`);
  await el.screenshot({ path: `${out}/${String(i).padStart(2, '0')}-${id}.png` });
  i += 1;
}
await page.screenshot({ path: `${out}/full.png`, fullPage: true });
console.log(JSON.stringify({ sections: ids, errors }, null, 1));
await browser.close();
