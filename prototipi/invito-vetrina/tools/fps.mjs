// Fluidità delle animazioni con CPU rallentata (simula un telefono di fascia media).
// Uso: node tools/fps.mjs [url] [rallentamento CPU, default 4]
import { launch } from './browser.mjs';
const base = process.argv[2] || 'http://localhost:8080/';
const rate = Number(process.argv[3] || 4);
const b = await launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const cdp = await p.context().newCDPSession(p);
await cdp.send('Emulation.setCPUThrottlingRate', { rate });

async function measure(label, action, ms) {
  await p.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    const loop = (t) => { window.__frames.push(t - last); last = t; if (window.__frames.length < 2000) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  await action();
  await p.waitForTimeout(ms);
  const f = await p.evaluate(() => window.__frames.slice(1));
  const avg = f.reduce((a, x) => a + x, 0) / f.length;
  const slow = f.filter((x) => x > 25).length;
  console.log(`${label}: ${(1000 / avg).toFixed(0)} fps medi · ${slow} fotogrammi oltre 25 ms su ${f.length} · peggiore ${Math.max(...f).toFixed(0)} ms`);
}

await p.goto(base, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await measure('Apertura della busta', () => p.click('.env__open'), 3600);
await measure('Scorrimento con comparsa delle sezioni', async () => {
  for (let i = 0; i < 20; i += 1) await p.mouse.wheel(0, 400);
}, 2500);
await b.close();
