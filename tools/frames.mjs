// Fotogrammi dell'apertura della busta, per controllarla rispetto allo storyboard.
// Uso: node tools/frames.mjs [url] [cartella]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8080/';
const out = process.argv[3] || 'frames';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(base, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
// Rallenta le animazioni ×4 per catturare i fotogrammi con precisione
const cdp = await p.context().newCDPSession(p);
await cdp.send('Animation.enable');
await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.25 });
await p.click('.env__open');
const t0 = Date.now();
for (const ms of [100, 400, 700, 1000, 1400, 1800, 2200, 2500, 3000, 3600]) {
  const target = ms * 4;
  const now = Date.now() - t0;
  if (target > now) await p.waitForTimeout(target - now);
  await p.screenshot({ path: `${out}/t${String(ms).padStart(4, '0')}.png` });
}
await p.waitForTimeout(4000);
await p.screenshot({ path: `${out}/t-fine.png` });
console.log(JSON.stringify({ errors, envGone: (await p.locator('.env').count()) === 0 }));
await b.close();
