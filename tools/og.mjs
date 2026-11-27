// Genera assets/og-image.jpg (1200×630) e assets/apple-touch-icon.png
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8080/';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(base + 'tools/og.html', { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: 'assets/og-image.jpg', type: 'jpeg', quality: 86 });
const q = await b.newPage({ viewport: { width: 180, height: 180 } });
await q.setContent(`<body style="margin:0;background:#EEE6DA;display:grid;place-items:center;height:180px"><img src="${base}assets/favicon.svg" width="140" height="140"></body>`);
await q.waitForTimeout(300);
await q.screenshot({ path: 'assets/apple-touch-icon.png' });
await b.close();
