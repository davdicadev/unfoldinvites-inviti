// Test di accettazione della landing (SVILUPPO-LANDING.md, punto 9), con il Worker simulato.
// Uso: npm run build && npm run test:e2e
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

import edge, { browserLang } from '../edge/index.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = Number(process.env.E2E_PORT) || 4329;
const BASE = `http://127.0.0.1:${PORT}`;
let server, browser;

// Server statico minimo sulla cartella dist (build con base "/").
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.xml': 'application/xml', '.txt': 'text/plain' };
async function serve(req, res) {
  // Come su Cloudflare: la home passa prima dal codice della lingua.
  if (new URL(req.url, BASE).pathname === '/') {
    const r = await edge.fetch(new Request(BASE + req.url, { headers: req.headers }), { ASSETS: { fetch: () => null } });
    if (r) return res.writeHead(r.status, Object.fromEntries(r.headers)).end();
  }
  let file = join(DIST, normalize(decodeURIComponent(new URL(req.url, BASE).pathname)));
  if (!file.startsWith(DIST)) return res.writeHead(403).end();
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
}

before(async () => {
  server = createServer(serve);
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

/** Pagina con il Worker e Turnstile simulati; raccoglie errori, violazioni CSP ed eventi. */
async function open(path, { count = null, width = 390, waitlist, reducedMotion = 'no-preference', consent = 0, locale = 'it-IT' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion, locale });
  // Scelta sul banner già fatta (0 = rifiutato), salvo consent: null per vedere il banner.
  if (consent !== null) await ctx.addInitScript((a) => localStorage.setItem('unfold_consent', JSON.stringify({ a, t: Date.now() })), consent);
  const page = await ctx.newPage();
  const problems = [];
  const events = [];
  const beacons = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (/Content Security Policy|Refused to/.test(m.text())) problems.push(m.text()); });
  const cors = { 'access-control-allow-origin': '*' };
  await page.route('**/api/count', (r) => r.fulfill({ json: { count }, headers: cors }));
  await page.route('**/api/referrals*', (r) => r.fulfill({ json: { count: 2 }, headers: cors }));
  await page.route('**/api/event', (r) => { events.push(JSON.parse(r.request().postData())); r.fulfill({ status: 204 }); });
  await page.route('**/api/waitlist', (r) => waitlist ? waitlist(r) : r.fulfill({ json: { status: 'ok', code: 'giuliaabcde' }, headers: cors }));
  // Cloudflare Web Analytics: nei test non serve (e non deve uscire in rete).
  await page.route('**/static.cloudflareinsights.com/**', (r) => { beacons.push(r.request().url()); r.fulfill({ contentType: 'text/javascript', body: '' }); });
  await page.route('**/challenges.cloudflare.com/**', (r) => r.fulfill({
    contentType: 'text/javascript',
    body: 'window.turnstile={render:function(el,o){setTimeout(function(){o.callback("tok")},10);return "w"},reset:function(){},remove:function(){}};',
  }));
  await page.goto(BASE + path);
  return { page, ctx, problems, events, beacons };
}

for (const width of [320, 390, 768, 1440]) {
  test(`nessuno scorrimento orizzontale a ${width}px`, async () => {
    for (const path of ['/', '/en/', '/grazie/?code=giuliaabcde', '/termini/']) {
      const { page, ctx, problems } = await open(path, { width });
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(sw <= width, `${path}: larghezza ${sw} > ${width}`);
      assert.deepEqual(problems, [], `${path}: errori o violazioni CSP`);
      await ctx.close();
    }
  });
}

test('SEO: title, description, canonical, hreflang, Open Graph e dati strutturati', async () => {
  const { page, ctx } = await open('/');
  assert.match(await page.title(), /^Unfold — Inviti di matrimonio digitali/);
  const desc = await page.getAttribute('meta[name=description]', 'content');
  assert.ok(desc.length >= 110 && desc.length <= 160, `description di ${desc.length} caratteri`);
  assert.ok(await page.$('link[rel=canonical]'));
  assert.equal(await page.locator('link[rel=alternate][hreflang]').count(), 3);
  const og = await page.getAttribute('meta[property="og:image"]', 'content');
  assert.match(og, /og-it\.jpg(\?v=\d+)?$/);
  const img = await page.request.get(BASE + new URL(og).pathname);
  assert.equal(img.status(), 200);
  const types = JSON.parse(await page.textContent('script[type="application/ld+json"]')).map((x) => x['@type']);
  assert.deepEqual(types, ['WebSite', 'Organization', 'FAQPage']);
  await ctx.close();
});

test('contatore nascosto sotto soglia o senza dati, visibile sopra (desktop, come nel design)', async () => {
  for (const [count, visible] of [[null, false], [12, false], [1234, true]]) {
    const { page, ctx } = await open('/', { count, width: 1440 });
    await page.waitForTimeout(400);
    const shown = await page.locator('[data-count-item]').filter({ visible: true }).count();
    assert.equal(shown > 0, visible, `count=${count}`);
    await ctx.close();
  }
});

test('?lang=en porta alla versione inglese tenendo il referral; demo in inglese', async () => {
  const { page, ctx } = await open('/?lang=en&ref=amica12345');
  await page.waitForURL(/\/en\/\?ref=amica12345$/);
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  assert.match(await page.getAttribute('a[data-demo="madreperla"][data-primary]', 'href'), /-en\.html$/);
  await ctx.close();
});

test('iscrizione: invia lingua e referral, poi apre la pagina di ringraziamento', async () => {
  let body;
  const { page, ctx, events } = await open('/en/?ref=amica12345', {
    waitlist: (r) => { body = r.request().postDataJSON(); r.fulfill({ json: { status: 'ok', code: 'juliaabcde' }, headers: { 'access-control-allow-origin': '*' } }); },
  });
  await page.fill('input[name=nome]', 'Julia');
  await page.fill('input[name=email]', 'julia@example.com');
  await page.check('input[name=consenso]', { force: true });
  await page.click('form button[type=submit]');
  await page.waitForURL(/\/en\/thanks\/\?n=Julia&code=juliaabcde/);
  assert.equal(body.lingua, 'en');
  assert.equal(body.ref, 'amica12345');
  assert.equal(body.turnstile, 'tok');
  assert.ok(events.some((e) => e.e === 'form_open'));
  assert.equal(await page.inputValue('#reflink'), 'unfoldinvites.com/en/?ref=juliaabcde');
  await ctx.close();
});

test('referral senza cookie: il codice resta nel cambio lingua', async () => {
  const { page, ctx } = await open('/?ref=amica12345', { width: 1440 });
  assert.equal(await page.evaluate(() => document.cookie), '');
  assert.deepEqual((await ctx.cookies()).filter((c) => c.domain.includes('127.0.0.1')), []);
  assert.match(await page.getAttribute('.lang a[lang=en]', 'href'), /\/en\/\?ref=amica12345$/);
  await ctx.close();
});

test('lingua: prima visita dal browser, scelta ricordata nel cookie', async () => {
  const de = await open('/?ref=amica12345', { locale: 'de-DE', width: 1440 });
  assert.match(de.page.url(), /\/en\/\?ref=amica12345$/);
  assert.equal(await de.page.evaluate(() => document.cookie), '', 'nessun cookie senza una scelta');
  await de.page.click('.lang a[lang=it]');
  await de.page.waitForURL((u) => u.pathname === '/' && u.search === '?ref=amica12345');
  const c = (await de.ctx.cookies()).find((x) => x.name === 'NEXT_LOCALE');
  assert.equal(c.value, 'it');
  assert.equal(c.path, '/');
  // Nuova visita dall'esterno: resta l'italiano scelto
  await de.page.goto(BASE + '/');
  assert.equal(await de.page.getAttribute('html', 'lang'), 'it');
  assert.deepEqual(de.problems, []);
  await de.ctx.close();

  // Browser italiano che sceglie l'inglese, dal telefono
  const it = await open('/');
  assert.equal(await it.page.getAttribute('html', 'lang'), 'it');
  await it.page.click('a.lang-m');
  await it.page.waitForURL(/\/en\/$/);
  await it.page.goto(BASE + '/');
  assert.match(it.page.url(), /\/en\/$/);
  await it.ctx.close();

  // ?lang= vince sul browser e vale come scelta
  const q = await open('/?lang=it', { locale: 'fr-FR' });
  assert.equal(await q.page.getAttribute('html', 'lang'), 'it');
  assert.match(await q.page.evaluate(() => document.cookie), /NEXT_LOCALE=it/);
  await q.ctx.close();
});

test('lingua: motori di ricerca, anteprime dei link e navigazione interna non si spostano', async () => {
  const go = async (headers) => (await edge.fetch(new Request('https://unfoldinvites.com/', { headers }), { ASSETS: { fetch: () => new Response('ok') } })).status;
  const en = { 'accept-language': 'en-US,en;q=0.9' };
  assert.equal(await go({ ...en, 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1' }), 302);
  assert.equal(await go({}), 200);
  for (const ua of ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Mozilla/5.0 (compatible; bingbot/2.0)', 'facebookexternalhit/1.1', 'WhatsApp/2.23.20.0']) {
    assert.equal(await go({ ...en, 'user-agent': ua }), 200, ua);
  }
  assert.equal(await go({ ...en, referer: 'https://unfoldinvites.com/en/' }), 200, 'cookie bloccati: il selettore IT funziona');
  assert.equal(await go({ ...en, referer: 'https://www.google.com/' }), 302);
  assert.equal(browserLang('en;q=0.5, it;q=0.9'), 'it');
  assert.equal(browserLang('de-DE,de;q=0.9,it;q=0.8'), 'en');
});

test('errori del form: email già in lista e troppi tentativi', async () => {
  for (const [res, text] of [[{ json: { status: 'exists' } }, /già in lista/], [{ status: 429, json: { error: 'rate_limited' } }, /Troppi tentativi/]]) {
    const { page, ctx } = await open('/', { waitlist: (r) => r.fulfill({ ...res, headers: { 'access-control-allow-origin': '*' } }) });
    await page.fill('input[name=nome]', 'Giulia');
    await page.fill('input[name=email]', 'giulia@example.it');
    await page.check('input[name=consenso]', { force: true });
    await page.click('form button[type=submit]');
    await page.getByText(text).first().waitFor();
    await ctx.close();
  }
});

test('eventi: apertura demo con collezione e prodotto, condivisione WhatsApp', async () => {
  const { page, ctx, events } = await open('/', { width: 1440 });
  await page.click('[data-product="popup"]');
  const a = page.locator('a[data-demo="santorini"][data-primary]');
  await a.evaluate((el) => el.addEventListener('click', (e) => e.preventDefault()));
  await a.click();
  await page.waitForTimeout(200);
  assert.deepEqual(events.find((e) => e.e === 'demo_open'), { e: 'demo_open', l: 'it', c: 'santorini', p: 'popup' });
  await ctx.close();

  const t = await open('/grazie/?code=giuliaabcde');
  const wa = t.page.locator('[data-wa-link]');
  await wa.evaluate((el) => el.addEventListener('click', (e) => e.preventDefault()));
  await wa.click();
  await t.page.waitForTimeout(200);
  assert.ok(t.events.some((e) => e.e === 'share_whatsapp'));
  await t.ctx.close();
});

test('movimento ridotto: solo dissolvenze, senza movimento né ritardi', async () => {
  const { page, ctx } = await open('/', { reducedMotion: 'reduce' });
  const s = await page.$eval('.hero__title .word:nth-child(3)', (el) => {
    const c = getComputedStyle(el);
    return { name: c.animationName, delay: c.animationDelay };
  });
  assert.deepEqual(s, { name: 'fade', delay: '0s' });
  await ctx.close();
});

test('banner cookie: Web Analytics parte solo dopo "Accetta"', async () => {
  const { page, ctx, problems, beacons, events } = await open('/', { consent: null });
  const banner = page.locator('[data-consent]');
  await banner.waitFor();
  await page.waitForTimeout(300);
  assert.equal(beacons.length, 0, 'nessuno script prima del consenso');
  assert.ok(events.some((e) => e.e === 'page_view' && e.p === 'home' && e.l === 'it'), 'pagina vista contata comunque');
  await page.click('[data-consent-accept]');
  await page.waitForTimeout(300);
  assert.ok(await banner.isHidden());
  assert.equal(beacons.length, 1);
  assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('unfold_consent'))).a, 1);
  await page.reload();
  await page.waitForTimeout(300);
  assert.ok(await banner.isHidden(), 'non lo richiede alla visita successiva');
  assert.equal(beacons.length, 2);
  assert.deepEqual(problems, []);
  await ctx.close();
});

test('banner cookie: la X rifiuta e la scelta si cambia dal footer', async () => {
  const { page, ctx, beacons } = await open('/en/', { consent: null, width: 1440 });
  const banner = page.locator('[data-consent]');
  await banner.waitFor();
  await page.click('.cookie-bar__close');
  assert.ok(await banner.isHidden());
  assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('unfold_consent'))).a, 0);
  await page.click('.footer__btn[data-consent-open]');
  assert.ok(await banner.isVisible());
  await page.click('[data-consent-accept]');
  await page.waitForTimeout(300);
  assert.equal(beacons.length, 1);
  await ctx.close();
});

test('banner cookie: consenso scaduto dopo 6 mesi', async () => {
  const { page, ctx } = await open('/privacy/', { consent: null });
  await page.evaluate(() => { localStorage.setItem('unfold_consent', JSON.stringify({ a: 0, t: Date.now() - 200 * 864e5 })); });
  await page.reload();
  await page.locator('[data-consent]').waitFor();
  await ctx.close();
});

test('mobile: le file scorrevoli non bloccano lo scorrimento verticale della pagina', async () => {
  const { page, ctx } = await open('/', { width: 390 });
  const stuck = await page.evaluate(() => [...document.querySelectorAll('.hscroll')].filter((el) => {
    const cs = getComputedStyle(el);
    return (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight;
  }).map((el) => el.className));
  assert.deepEqual(stuck, []);
  await ctx.close();
});

test('pannello degli sposi: da computer finestra e telefono, da telefono solo il telefono, in due lingue', async () => {
  for (const [path, title] of [['/?lang=it', 'Raccogliete le risposte'], ['/en/', 'Collect the replies']]) {
    for (const [width, windows, phones] of [[1440, 2, 2], [390, 0, 2]]) {
      const context = await browser.newContext({ viewport: { width, height: 844 } });
      const page = await context.newPage();
      await page.goto(BASE + path);
      const section = page.locator('#pannello');
      const heading = section.locator('h2');
      await heading.scrollIntoViewIfNeeded();
      await page.waitForFunction((el) => { for (let n = el; n; n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 1) return false; return true; }, await heading.elementHandle());
      await section.getByRole('heading', { name: title }).scrollIntoViewIfNeeded();
      const images = section.locator('img').filter({ visible: true });
      assert.equal(await images.count(), windows + phones);
      for (const img of await images.all()) {
        await img.scrollIntoViewIfNeeded();
        await page.waitForFunction((el) => el.complete && el.naturalWidth > 0, await img.elementHandle());
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      await context.close();
    }
  }
});
