// Genera le immagini di anteprima social (1200×630) e il logo quadrato per i dati strutturati.
// Uso: npm run og, poi aumentare ?v= di og:image in src/layouts/Base.astro  (rigenera public/og-it.jpg, public/og-en.jpg, public/logo-512.png)
// Provvisorie: composte dagli screenshot reali delle demo. Sostituibili con un'immagine definitiva
// salvando un JPEG 1200×630 con lo stesso nome.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Playwright: quello installato nel sistema (o in node_modules, se presente).
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const b64 = (p) => readFileSync(root + p).toString('base64');
const font = (pkg, file) => `url(data:font/woff2;base64,${b64(`node_modules/@fontsource/${pkg}/files/${file}`)})`;
const shot = (id) => `data:image/webp;base64,${b64(`src/assets/shots/${id}-cover.webp`)}`;

// Testi già usati nella landing (it.json / en.json).
const texts = {
  it: { eyebrow: 'Inviti di matrimonio digitali', a: "L'invito che si apre come\u00a0una ", em: 'busta\u00a0vera', t1: 'Si apre da WhatsApp, senza app', t2: 'Conferme degli ospiti in un unico posto' },
  en: { eyebrow: 'Digital wedding invitations', a: 'The invitation that opens like a ', em: 'real\u00a0envelope', t1: 'Opens straight from WhatsApp, no app needed', t2: "All your guests' replies in one place" },
};

const logo = (size, stroke, flap) => `<svg width="${size}" height="${size}" viewBox="0 0 60 60" fill="none"><path d="M8 26 L30 8 L52 26" stroke="${flap}" stroke-width="3" stroke-linejoin="round"/><rect x="8" y="26" width="44" height="28" stroke="${stroke}" stroke-width="3"/><path d="M8 26 L30 42 L52 26" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/></svg>`;
const check = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M4 10.5 L8.2 14.5 L16 6" stroke="#E7DCC6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Composizione a tre colonne. WhatsApp (soprattutto da computer) mostra solo il quadrato centrale
// (x 285–915): lì stanno il logo e i telefoni, interi; titolo a sinistra e vantaggi a destra.
const css = `
@font-face { font-family: Playfair; src: ${font('playfair-display', 'playfair-display-latin-400-normal.woff2')}; font-weight: 400; }
@font-face { font-family: Playfair; src: ${font('playfair-display', 'playfair-display-latin-400-italic.woff2')}; font-weight: 400; font-style: italic; }
@font-face { font-family: Montserrat; src: ${font('montserrat', 'montserrat-latin-500-normal.woff2')}; font-weight: 500; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { width: 1200px; height: 630px; overflow: hidden; background: #4F6B5A; color: #FAF7F2; font-family: Montserrat, sans-serif; position: relative; }
.ring { position: absolute; left: 600px; top: 345px; width: 560px; height: 560px; margin: -280px; border-radius: 50%; border: 1px solid rgba(231,220,198,.22); }
.ring.r2 { width: 700px; height: 700px; margin: -350px; border-color: rgba(231,220,198,.14); }
.brand { position: absolute; left: 0; right: 0; top: 34px; display: flex; justify-content: center; align-items: center; gap: 12px; font-family: Playfair; font-size: 36px; }
.phone { position: absolute; width: 196px; height: 424px; border-radius: 28px; padding: 6px; background: #1E1B18; box-shadow: 0 24px 50px rgba(0,0,0,.35); }
.phone img { width: 100%; height: 100%; object-fit: cover; border-radius: 22px; display: block; }
.p2 { left: 502px; top: 116px; z-index: 2; }
.p1 { left: 372px; top: 150px; transform: rotate(-8deg); }
.p3 { left: 632px; top: 150px; transform: rotate(8deg); }
.left { position: absolute; left: 56px; top: 0; bottom: 0; width: 220px; display: flex; flex-direction: column; justify-content: center; gap: 18px; }
.eyebrow { font-size: 12px; letter-spacing: .2em; text-transform: uppercase; color: #E7DCC6; line-height: 1.6; }
h1 { font-family: Playfair; font-weight: 400; font-size: 38px; line-height: 1.12; }
h1 em { color: #E7DCC6; }
.right { position: absolute; right: 56px; top: 0; bottom: 0; width: 220px; display: flex; flex-direction: column; justify-content: center; gap: 22px; }
.item { display: flex; gap: 10px; align-items: flex-start; font-size: 16px; line-height: 1.45; }
.item svg { flex: none; margin-top: 2px; }
.url { margin-top: 10px; padding-top: 18px; border-top: 1px solid rgba(231,220,198,.35); font-size: 15px; color: #E7DCC6; letter-spacing: .03em; }
`;

const page = (t) => `<!doctype html><html><head><style>${css}</style></head><body>
<div class="ring"></div><div class="ring r2"></div>
<div class="brand">${logo(38, '#FAF7F2', '#E7DCC6')}Unfold</div>
<div class="phone p1"><img src="${shot('zagara')}"></div>
<div class="phone p3"><img src="${shot('santorini')}"></div>
<div class="phone p2"><img src="${shot('madreperla')}"></div>
<div class="left">
  <p class="eyebrow">${t.eyebrow}</p>
  <h1>${t.a}<em>${t.em}</em></h1>
</div>
<div class="right">
  <p class="item">${check}<span>${t.t1}</span></p>
  <p class="item">${check}<span>${t.t2}</span></p>
  <p class="url">unfoldinvites.com</p>
</div>
</body></html>`;

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [lang, t] of Object.entries(texts)) {
  await p.setContent(page(t), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  // JPEG leggero: WhatsApp a volte ignora le anteprime troppo pesanti.
  writeFileSync(`${root}public/og-${lang}.jpg`, await p.screenshot({ type: 'jpeg', quality: 82 }));
}
// Logo quadrato (Organization.logo): Google lo vuole raster, almeno 112×112.
await p.setViewportSize({ width: 512, height: 512 });
await p.setContent(`<body style="margin:0">${readFileSync(root + 'public/favicon.svg', 'utf8').replace('<svg ', '<svg width="512" height="512" ')}</body>`);
writeFileSync(`${root}public/logo-512.png`, await p.screenshot({ type: 'png' }));
await browser.close();
console.log('og-it.jpg, og-en.jpg, logo-512.png aggiornati');
