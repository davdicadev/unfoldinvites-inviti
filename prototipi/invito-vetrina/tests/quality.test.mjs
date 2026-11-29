// Movimento ridotto, contenuti estremi, accessibilità (axe-core) e peso iniziale.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { serve, launch, newPage, ready, showAll, ensureOut, fixture } from './helpers.mjs';

const require = createRequire(import.meta.url);
let server;
let browser;
before(async () => { server = await serve(); browser = await launch(); });
after(async () => { await browser?.close(); await server?.close(); });

async function noHorizontalScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}

test('movimento ridotto: dissolvenza della busta, niente gesto da grattare', async () => {
  const page = await newPage(browser, { reducedMotion: 'reduce' });
  await page.goto(server.url);
  await ready(page);
  await page.click('.env__open');
  await page.waitForSelector('.env', { state: 'detached', timeout: 900 });
  assert.equal(await page.locator('.scratch__canvas').count(), 0);
  await page.click('[data-scratch-reveal]');
  await page.waitForTimeout(600);
  assert.equal(await page.getAttribute('.scratch', 'data-state'), 'revealed');
  assert.deepEqual(page.errors, []);
  await page.close();
});

const EXTREMES = {
  'nomi-lunghi': (c) => {
    c.couple.partner1 = 'Maria Benedetta';
    c.couple.partner2 = 'Massimiliano';
    c.sections.find((s) => s.type === 'free').text = Array(8).fill('Una riga di testo piuttosto lunga scritta dagli sposi.').join('\n');
  },
  'senza-foto': (c) => {
    c.sections.find((s) => s.type === 'story').photos = [];
    c.sections.find((s) => s.type === 'gallery').photos = [];
  },
  'tre-foto': (c) => {
    const g = c.sections.find((s) => s.type === 'gallery');
    g.photos = g.photos.slice(0, 3);
  },
  'ordine-diverso': (c) => {
    const [cover, ...rest] = c.sections;
    const closing = rest.pop();
    c.sections = [cover, ...rest.reverse(), closing];
  },
  'solo-essenziale': (c) => {
    c.tier = 'essential';
    c.sections = c.sections.filter((s) => ['cover', 'countdown', 'ceremony', 'schedule', 'dresscode', 'story', 'free', 'closing'].includes(s.type));
  },
  'sezioni-tolte': (c) => {
    c.sections = c.sections.filter((s) => ['cover', 'closing'].includes(s.type));
  },
  'due-sezioni-libere': (c) => {
    const free = c.sections.find((s) => s.type === 'free');
    c.sections.splice(3, 0, { ...free, title: 'Seconda sezione libera', photo: { src: 'assets/photos/foto-03.svg', alt: 'Tramonto' } });
  },
  'evento-passato': (c) => {
    c.event.start = '2020-06-12T16:00:00+02:00';
  },
  'arabo-rtl': (c) => {
    c.meta.lang = 'ar';
    c.meta.dir = 'rtl';
  },
};

for (const [name, mutate] of Object.entries(EXTREMES)) {
  test(`contenuti estremi: ${name}`, async () => {
    const path = await fixture(name, mutate);
    const out = await ensureOut();
    const page = await newPage(browser);
    await page.goto(`${server.url}?open=1&content=${path}`);
    await ready(page);
    await showAll(page);
    assert.deepEqual(page.errors, []);
    assert.ok(await noHorizontalScroll(page), 'nessuno scorrimento orizzontale');
    await page.screenshot({ path: join(out, `estremo-${name}.png`), fullPage: true });
    if (name === 'nomi-lunghi') {
      // Nessuna parola spezzata: ogni parola del nome sta nella sua riga
      const ok = await page.$$eval('.names__one, .names__two', (els) => els.every((el) => {
        const r = document.createRange();
        r.selectNodeContents(el);
        const words = el.textContent.trim().split(/\s+/).length;
        return r.getClientRects().length <= words;
      }));
      assert.ok(ok, 'nomi lunghi senza parole spezzate');
    }
    if (name === 'sezioni-tolte') assert.equal(await page.locator('main > section').count(), 2);
    if (name === 'senza-foto') assert.equal(await page.locator('#gallery').count(), 0, 'galleria vuota non mostrata');
    if (name === 'evento-passato') assert.match(await page.textContent('#countdown'), /Ci siamo sposati!/);
    if (name === 'due-sezioni-libere') assert.equal(await page.locator('[data-section="free"]').count(), 2);
    await page.close();
  });
}

test('larghezza 320 px: nessuno scorrimento orizzontale', async () => {
  const page = await newPage(browser, { viewport: { width: 320, height: 640 } });
  await page.goto(server.url);
  await ready(page);
  assert.ok(await noHorizontalScroll(page));
  await page.goto(`${server.url}?open=1`);
  await ready(page);
  assert.ok(await noHorizontalScroll(page));
  await page.close();
});

test('accessibilità: nessuna violazione grave (axe-core)', async () => {
  const axe = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
  const page = await newPage(browser);
  for (const url of [server.url, `${server.url}?open=1`]) {
    await page.goto(url);
    await ready(page);
    if (url.includes('open')) await showAll(page);
    await page.addScriptTag({ content: axe });
    const result = await page.evaluate(async () => window.axe.run(document, { resultTypes: ['violations'] }));
    const serious = result.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
    assert.deepEqual(
      serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`),
      [],
      url
    );
  }
  await page.close();
});

test('peso iniziale prima dell\'apertura della busta ≤ 1 MB', async () => {
  const page = await newPage(browser);
  let bytes = 0;
  const files = [];
  page.on('response', async (res) => {
    try {
      const len = (await res.body()).length;
      bytes += len;
      files.push([res.url().replace(server.url, ''), len]);
    } catch { /* redirect */ }
  });
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  assert.ok(!files.some(([f]) => f.endsWith('.mp3')), 'la musica non si scarica prima del tocco');
  assert.ok(bytes <= 1024 * 1024, `peso iniziale ${(bytes / 1024).toFixed(0)} KB`);
  console.log(`peso iniziale: ${(bytes / 1024).toFixed(0)} KB in ${files.length} file`);
  await page.close();
});

test('index.html precarica tutti i moduli JS (niente catena di import)', async () => {
  const { readdir } = await import('node:fs/promises');
  const { ROOT } = await import('./helpers.mjs');
  const html = await readFile(join(ROOT, 'index.html'), 'utf8');
  const files = (await readdir(join(ROOT, 'src'), { recursive: true }))
    .filter((f) => f.endsWith('.js'))
    .map((f) => `src/${f.replaceAll('\\', '/')}`);
  const missing = files.filter((f) => !html.includes(`rel="modulepreload" href="${f}"`));
  assert.deepEqual(missing, [], 'aggiungi questi moduli ai <link rel="modulepreload"> di index.html');
});
