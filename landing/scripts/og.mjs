// Genera le immagini di anteprima social (1200×630) e il logo quadrato per i dati strutturati.
// Uso: npm run og  (rigenera public/og-it.jpg, public/og-en.jpg, public/logo-512.png)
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

const texts = {
  it: { eyebrow: 'Inviti di matrimonio digitali', a: "L'invito che si apre come una ", em: 'busta\u00a0vera' },
  en: { eyebrow: 'Digital wedding invitations', a: 'The invitation that opens like a ', em: 'real\u00a0envelope' },
};

const logo = (stroke, flap) => `<svg width="44" height="44" viewBox="0 0 60 60" fill="none"><path d="M8 26 L30 8 L52 26" stroke="${flap}" stroke-width="3" stroke-linejoin="round"/><rect x="8" y="26" width="44" height="28" stroke="${stroke}" stroke-width="3"/><path d="M8 26 L30 42 L52 26" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/></svg>`;

const css = `
@font-face { font-family: Playfair; src: ${font('playfair-display', 'playfair-display-latin-400-normal.woff2')}; font-weight: 400; }
@font-face { font-family: Playfair; src: ${font('playfair-display', 'playfair-display-latin-400-italic.woff2')}; font-weight: 400; font-style: italic; }
@font-face { font-family: Montserrat; src: ${font('montserrat', 'montserrat-latin-500-normal.woff2')}; font-weight: 500; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; background: #4F6B5A; color: #FAF7F2; font-family: Montserrat, sans-serif; position: relative; }
.copy { position: absolute; left: 80px; top: 0; bottom: 0; width: 560px; display: flex; flex-direction: column; justify-content: center; gap: 28px; }
.brand { display: flex; align-items: center; gap: 14px; font-family: Playfair; font-size: 40px; }
.eyebrow { font-size: 15px; letter-spacing: .2em; text-transform: uppercase; color: #E7DCC6; }
h1 { font-family: Playfair; font-weight: 400; font-size: 62px; line-height: 1.1; }
h1 em { color: #E7DCC6; }
.url { font-size: 18px; color: #E7DCC6; letter-spacing: .04em; }
.ring { position: absolute; right: -160px; bottom: -220px; width: 620px; height: 620px; border-radius: 50%; border: 1px solid rgba(231,220,198,.25); }
.ring.r2 { width: 760px; height: 760px; right: -230px; bottom: -290px; }
.phone { position: absolute; width: 212px; height: 458px; border-radius: 30px; padding: 7px; background: #1E1B18; box-shadow: 0 30px 60px rgba(0,0,0,.35); }
.phone img { width: 100%; height: 100%; object-fit: cover; border-radius: 24px; display: block; }
.p1 { left: 700px; top: 120px; transform: rotate(-8deg); }
.p3 { left: 940px; top: 120px; transform: rotate(8deg); }
.p2 { left: 815px; top: 80px; z-index: 2; }
`;

const page = (t) => `<!doctype html><html><head><style>${css}</style></head><body>
<div class="ring"></div><div class="ring r2"></div>
<div class="copy">
  <div class="brand">${logo('#FAF7F2', '#E7DCC6')}Unfold</div>
  <p class="eyebrow">${t.eyebrow}</p>
  <h1>${t.a}<em>${t.em}</em></h1>
  <p class="url">unfoldinvites.com</p>
</div>
<div class="phone p1"><img src="${shot('zagara')}"></div>
<div class="phone p3"><img src="${shot('santorini')}"></div>
<div class="phone p2"><img src="${shot('madreperla')}"></div>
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
