// Prepara le immagini di Zagara dagli originali di Claude Design (cartella "Invito 3").
// Uso: node packages/templates/zagara/tools/make-assets.mjs "<cartella Invito 3>"
// Serve sharp (dipendenza di apps/web). Le illustrazioni sono ritagliate sulla parte
// che si vede nelle sezioni e ricompresse in WebP, per restare sotto 1,5 MB di decori.
import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, statSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.resolve(here, '../../../../apps/web/package.json'));
const sharp = require('sharp');

const src = process.argv[2];
if (!src) throw new Error('Indica la cartella con gli originali (Invito 3)');
const out = path.resolve(here, '../assets');
for (const d of ['art', 'video', 'photos']) mkdirSync(path.join(out, d), { recursive: true });

const S = (f) => path.join(src, f);
const W = (f) => path.join(src, 'web', f);

/** Ritaglio verticale centrato su y (0–1) con l'altezza h, poi WebP. */
async function crop(file, dest, { w = 640, h, y = 0.5, q = 70, alpha = false } = {}) {
  const img = sharp(file);
  const m = await img.metadata();
  const scale = w / m.width;
  const H = Math.round(m.height * scale);
  const hh = Math.min(h ?? H, H);
  const top = Math.max(0, Math.min(H - hh, Math.round(H * y - hh / 2)));
  await sharp(file).resize({ width: w }).extract({ left: 0, top, width: w, height: hh })
    .webp({ quality: q, alphaQuality: alpha ? 80 : 100, effort: 6 }).toFile(path.join(out, dest));
}
const webp = (file, dest, { w, q = 72 } = {}) => sharp(file).resize(w ? { width: w } : undefined).webp({ quality: q, effort: 6 }).toFile(path.join(out, dest));
const jpg = (file, dest, { w, q = 72 } = {}) => sharp(file).resize(w ? { width: w } : undefined).jpeg({ quality: q, mozjpeg: true }).toFile(path.join(out, dest));

// Carta, maiolica, ramo, foglio, tasca della busta
await jpg(S('zagara-carta-sfondo.jpg'), 'art/carta.jpg', { w: 640, q: 70 });
await jpg(W('zagara-maiolica.jpg'), 'art/maiolica.jpg', { q: 78 });
await webp(S('zagara-ramo-limone-web.webp'), 'art/ramo-limone.webp', { w: 480, q: 72 });
await webp(S('zagara-carta-web.webp'), 'art/foglio.webp', { w: 640, q: 72 });
await jpg(S('zagara-busta-aperta-web.jpg'), 'art/busta-aperta.jpg', { q: 68 });
await webp(W('zagara-gratta.webp'), 'art/gratta.webp', { w: 240, q: 75 });

// Illustrazioni delle sezioni: ritaglio sulla parte visibile nelle tavole
await crop(W('zagara-chiesa.webp'), 'art/chiesa.webp', { h: 520, y: 0.3 });
await crop(W('zagara-terrazza.webp'), 'art/terrazza.webp', { h: 560, y: 0.55 });
await crop(W('zagara-dresscode.webp'), 'art/dresscode.webp', { h: 500, y: 0.62 });
await crop(W('zagara-vespa.webp'), 'art/vespa.webp', { h: 440, y: 0.78 });
await crop(W('zagara-traghetto.webp'), 'art/traghetto.webp', { h: 440, y: 0.54 });
await crop(W('zagara-terrazza-sera.webp'), 'art/terrazza-sera.webp', { h: 500, y: 0.52 });
await crop(W('zagara-porta-blu.webp'), 'art/porta-blu.webp', { h: 620, y: 0.45 });
await crop(W('zagara-arco-finale.webp'), 'art/arco-finale.webp', { h: 680, y: 0.38 });
await webp(W('zagara-baia-16x9.webp'), 'art/baia-tramonto.webp', { w: 1200, q: 66 });
for (const v of ['anelli', 'calici', 'tavola', 'torta', 'ballo', 'fuochi']) {
  await webp(W(`zagara-vig-${v}.webp`), `art/vig-${v}.webp`, { w: 144, q: 78 });
}
// Strati del pop-up (con trasparenza)
for (const p of ['paese', 'barche', 'limoni']) await webp(W(`zagara-pop-${p}.webp`), `art/pop-${p}.webp`, { w: 760, q: 72 });

// Video (già compressi) e locandine
for (const f of ['zagara-apertura-web.mp4', 'zagara-apertura-web.webm', 'zagara-baia-loop-web.mp4', 'zagara-baia-loop-web.webm']) {
  copyFileSync(S(f), path.join(out, 'video', f.replace('zagara-', '').replace('-web', '')));
}
await jpg(S('zagara-apertura-poster.jpg'), 'video/apertura-poster.jpg', { q: 74 });
await jpg(S('zagara-baia-loop-poster.jpg'), 'video/baia-poster.jpg', { w: 540, q: 72 });

// Foto d'esempio (solo per la demo: la coppia le sostituisce con le sue)
const photos = [
  ['zagara-terrazza.webp', 'foto-01-v.webp', 576, 768, 0.5],
  ['zagara-chiesa.webp', 'foto-02-v.webp', 576, 768, 0.4],
  ['zagara-traghetto.webp', 'foto-03-o.webp', 768, 512, 0.55],
  ['zagara-porta-blu.webp', 'foto-04-v.webp', 576, 768, 0.5],
  ['zagara-vespa.webp', 'foto-05-o.webp', 768, 512, 0.75],
  ['zagara-terrazza-sera.webp', 'foto-06-o.webp', 768, 512, 0.5],
];
for (const [f, dest, w, h, y] of photos) {
  const m = await sharp(W(f)).metadata();
  const scale = Math.max(w / m.width, h / m.height);
  const rw = Math.round(m.width * scale), rh = Math.round(m.height * scale);
  const top = Math.max(0, Math.min(rh - h, Math.round(rh * y - h / 2)));
  await sharp(W(f)).resize(rw, rh).extract({ left: Math.round((rw - w) / 2), top, width: w, height: h })
    .webp({ quality: 66, effort: 6 }).toFile(path.join(out, 'photos', dest));
}

const kb = (d) => readdirSync(path.join(out, d)).map((f) => [f, Math.round(statSync(path.join(out, d, f)).size / 1024)]);
for (const d of ['art', 'video', 'photos']) {
  const list = kb(d);
  console.log(`${d}: ${list.reduce((a, [, s]) => a + s, 0)} KB`);
  for (const [f, s] of list) console.log(`  ${f} ${s} KB`);
}
