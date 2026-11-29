// Flussi chiave dell'invito: busta, sezioni, gratta e scopri, RSVP, musica.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { serve, launch, newPage, ready, showAll, ensureOut } from './helpers.mjs';

let server;
let browser;
before(async () => { server = await serve(); browser = await launch(); });
after(async () => { await browser?.close(); await server?.close(); });

test('screenshot 390×844 della busta e di ogni sezione', async () => {
  const out = await ensureOut();
  const page = await newPage(browser);
  await page.goto(server.url);
  await ready(page);
  await page.screenshot({ path: join(out, '00-busta.png') });
  await page.goto(`${server.url}?open=1`);
  await ready(page);
  await showAll(page);
  const ids = await page.$$eval('main > section', (els) => els.map((e) => e.id));
  assert.equal(ids.length, 15, 'tutte le sezioni di content.json sono presenti');
  for (const [i, id] of ids.entries()) {
    await page.locator(`#${id}`).screenshot({ path: join(out, `${String(i + 1).padStart(2, '0')}-${id}.png`) });
  }
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('busta: pagina bloccata, apertura animata, copertina e focus', async () => {
  const page = await newPage(browser);
  await page.goto(server.url);
  await ready(page);
  assert.ok(await page.evaluate(() => document.documentElement.classList.contains('is-sealed')), 'scorrimento bloccato');
  assert.ok(await page.evaluate(() => document.getElementById('invito').inert), 'invito inerte sotto la busta');
  assert.equal(await page.locator('.music').isVisible(), false, 'bottone musica nascosto prima dell\'apertura');
  await page.click('.env__open');
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('.env').count(), 1, 'a 1,2 s la sequenza è in corso');
  await page.waitForSelector('.env', { state: 'detached', timeout: 4000 });
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('is-sealed')), false);
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1');
  await page.waitForTimeout(1500);
  assert.equal(await page.$eval('.cover__names', (e) => getComputedStyle(e.parentElement).opacity), '1');
  assert.equal(await page.getAttribute('.music', 'aria-pressed'), 'true', 'la musica parte al tocco');
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('busta: un secondo tocco salta alla copertina', async () => {
  const page = await newPage(browser);
  await page.goto(server.url);
  await ready(page);
  await page.click('.env__open');
  await page.waitForTimeout(300);
  await page.mouse.click(195, 200);
  await page.waitForSelector('.env', { state: 'detached', timeout: 800 });
  assert.equal(await page.$eval('.cover__names', (e) => getComputedStyle(e.parentElement).opacity), '1');
  await page.close();
});

test('gratta e scopri: col gesto oltre il 55% si svela', async () => {
  const page = await newPage(browser);
  await page.goto(`${server.url}?open=1`);
  await ready(page);
  const canvas = page.locator('.scratch__canvas');
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200); // fine della comparsa allo scorrere
  const b = await canvas.boundingBox();
  await page.mouse.move(b.x + 145, b.y + 20); // dentro l'arco: fuori dal ritaglio il tocco non arriva
  await page.mouse.down();
  for (let y = 30; y < 360; y += 26) {
    await page.mouse.move(b.x + 280, b.y + y, { steps: 8 });
    await page.mouse.move(b.x + 10, b.y + y + 13, { steps: 8 });
  }
  await page.mouse.up();
  await page.waitForTimeout(800);
  assert.equal(await page.getAttribute('.scratch', 'data-state'), 'revealed');
  assert.equal(await page.isVisible('.scratch__cta'), true);
  assert.match(await page.getAttribute('.scratch__card', 'aria-label'), /Ci sposiamo/);
  await page.close();
});

test('gratta e scopri: il bottone "Scopri la sorpresa" svela e porta il focus alla conferma', async () => {
  const page = await newPage(browser);
  await page.goto(`${server.url}?open=1`);
  await ready(page);
  await page.click('[data-scratch-reveal]');
  await page.waitForTimeout(800);
  assert.equal(await page.getAttribute('.scratch', 'data-state'), 'revealed');
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('scratch__cta')), true);
  await page.close();
});

test('RSVP: validazione, invio, conferma e modifica', async () => {
  const page = await newPage(browser);
  await page.goto(`${server.url}?open=1`);
  await ready(page);
  await page.click('.rsvp__submit');
  assert.match(await page.textContent('.rsvp__summary'), /Mancano 2 informazioni/);
  assert.equal(await page.getAttribute('#rsvp-name', 'aria-invalid'), 'true');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'rsvp-name', 'focus sul primo campo da correggere');
  await page.fill('#rsvp-name', 'Anna Rossi');
  await page.click('.rsvp__submit');
  assert.match(await page.textContent('.rsvp__summary'), /Manca 1 informazione/);
  await page.check('input[name=attending][value=yes]');
  await page.click('[data-step="1"]');
  await page.click('[data-step="1"]');
  await page.fill('#rsvp-allergies', 'glutine');
  await page.click('.rsvp__submit');
  await page.waitForSelector('.rsvp__done:not([hidden])', { timeout: 3000 });
  await page.waitForTimeout(1500);
  assert.equal(await page.textContent('.rsvp__thanks'), 'Grazie, Anna!');
  assert.match(await page.textContent('.rsvp__recap'), /Accompagnatori\s*2/);
  await page.click('.rsvp__edit');
  assert.equal(await page.inputValue('#rsvp-name'), 'Anna Rossi', 'la modifica riapre il modulo compilato');
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('RSVP: chi risponde "No" non vede accompagnatori e allergie', async () => {
  const page = await newPage(browser);
  await page.goto(`${server.url}?open=1`);
  await ready(page);
  await page.fill('#rsvp-name', 'Luca');
  await page.check('input[name=attending][value=no]');
  assert.equal(await page.isVisible('[data-field="companions"]'), false);
  assert.equal(await page.isVisible('[data-field="allergies"]'), false);
  await page.click('.rsvp__submit');
  await page.waitForSelector('.rsvp__done:not([hidden])', { timeout: 3000 });
  assert.equal(await page.textContent('.rsvp__thanks'), 'Ci mancherai, Luca');
  await page.close();
});

test('stepper accompagnatori: limiti 0 e massimo', async () => {
  const page = await newPage(browser);
  await page.goto(`${server.url}?open=1`);
  await ready(page);
  assert.equal(await page.isDisabled('[data-step="-1"]'), true);
  for (let i = 0; i < 6; i += 1) {
    if (!(await page.isDisabled('[data-step="1"]'))) await page.click('[data-step="1"]');
  }
  assert.equal(await page.textContent('.stepper__val'), '4');
  assert.equal(await page.isDisabled('[data-step="1"]'), true);
  await page.close();
});

test('musica: il bottone mette in pausa e ricorda la scelta', async () => {
  const page = await newPage(browser);
  await page.goto(server.url);
  await ready(page);
  await page.click('.env__open');
  await page.waitForSelector('.env', { state: 'detached', timeout: 4000 });
  await page.click('.music');
  assert.equal(await page.getAttribute('.music', 'aria-pressed'), 'false');
  assert.equal(await page.getAttribute('.music', 'aria-label'), 'Avvia la musica');
  await page.reload();
  await ready(page);
  await page.click('.env__open');
  await page.waitForSelector('.env', { state: 'detached', timeout: 4000 });
  assert.equal(await page.getAttribute('.music', 'aria-pressed'), 'false', 'scelta ricordata nella sessione');
  await page.close();
});

test('FAQ, copia IBAN e galleria', async () => {
  const page = await newPage(browser, { permissions: ['clipboard-read', 'clipboard-write'] });
  await page.goto(`${server.url}?open=1`);
  await ready(page);
  await page.click('#faq .faq__item:nth-child(2) .faq__q');
  assert.equal(await page.getAttribute('#faq .faq__item:nth-child(2) .faq__q', 'aria-expanded'), 'true');
  await page.click('.iban__copy');
  await page.waitForFunction(() => document.querySelector('.iban__copy-txt').textContent === 'Copiato', null, { timeout: 2000 });
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'IT60X0542811101000000123456');
  await page.click('.gal__btn >> nth=0');
  assert.equal(await page.textContent('.lightbox__count'), '1 di 12');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.textContent('.lightbox__count'), '2 di 12');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('gal__btn')), true, 'focus torna alla foto');
  await page.close();
});

test('galleria: swipe tra le foto, foto 4:3 orizzontali e verticali', async () => {
  const page = await newPage(browser, { hasTouch: true });
  await page.goto(`${server.url}?open=1`);
  await ready(page);
  await page.click('.gal__btn >> nth=1');
  await page.waitForTimeout(200);
  assert.equal(await page.textContent('.lightbox__count'), '2 di 12');
  const vp = await page.locator('.lightbox__viewport').boundingBox();
  const swipe = async (from, to) => {
    await page.mouse.move(vp.x + from, vp.y + vp.height / 2);
    await page.mouse.down();
    await page.mouse.move(vp.x + to, vp.y + vp.height / 2 + 4, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(400);
  };
  await swipe(300, 80); // verso sinistra → successiva
  assert.equal(await page.textContent('.lightbox__count'), '3 di 12');
  await swipe(80, 320); // verso destra → precedente
  assert.equal(await page.textContent('.lightbox__count'), '2 di 12');
  await swipe(200, 180); // movimento breve → resta
  assert.equal(await page.textContent('.lightbox__count'), '2 di 12');
  // Le foto caricate hanno le proporzioni 4:3 o 3:4
  const ratios = await page.$$eval('.lightbox__img[src]', (imgs) => imgs.map((i) => +(i.naturalWidth / i.naturalHeight).toFixed(2)));
  assert.ok(ratios.includes(1.33) && ratios.includes(0.75), `proporzioni: ${ratios}`);
  await page.keyboard.press('Escape');
  assert.deepEqual(page.errors, []);
  await page.close();
});
