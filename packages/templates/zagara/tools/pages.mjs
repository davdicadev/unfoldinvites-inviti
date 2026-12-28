// Pagine di prova di Zagara per GitHub Pages (ramo delle pagine, cartella data come argomento):
//   invito-zagara.html, save-the-date-zagara.html, pop-up-zagara.html (+ versioni -en)
//   t/zagara/: fogli di stile, file del template e i tre runtime raccolti con esbuild.
// Uso: node packages/templates/zagara/tools/pages.mjs <cartella delle pagine>
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDocument, zagara, zagaraPopup, zagaraStd } from '../../index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(here, '..');
const out = path.resolve(process.argv[2] ?? '.');
const require = createRequire(path.resolve(here, '../../../../apps/web/package.json'));
const { build } = require('esbuild');

const base = 't/zagara/';
const dest = path.join(out, 't', 'zagara');
rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(path.join(src, 'styles'), path.join(dest, 'styles'), { recursive: true });
cpSync(path.join(src, 'assets'), path.join(dest, 'assets'), { recursive: true });

const pages = [
  [zagara, 'invito-zagara'],
  [zagaraStd, 'save-the-date-zagara'],
  [zagaraPopup, 'pop-up-zagara'],
];

for (const [t, name] of pages) {
  await build({
    entryPoints: [path.join(src, t.runtime)],
    bundle: true,
    format: 'esm',
    minify: true,
    target: 'es2020',
    outfile: path.join(dest, 'bundle', t.runtime),
    logLevel: 'warning',
  });
  const file = (l) => (l === 'it' ? `${name}.html` : `${name}-${l}.html`);
  for (const lang of t.demo.languages) {
    const html = renderDocument({ template: t, content: t.demo, lang, assetBase: base, languageHref: file });
    writeFileSync(path.join(out, file(lang)), html);
    console.log(`${file(lang)} (${t.id})`);
  }
}
