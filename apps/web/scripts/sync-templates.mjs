// Copia i file dei template che servono al browser (CSS, JS, font, foto di
// esempio) in public/t/<id>/v<versione>/, da dove li carica l'anteprima.
// Gira prima di dev e build. La cartella public/t non va nel repository.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { templates } from "@unfold/templates";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.dirname(fileURLToPath(import.meta.resolve("@unfold/templates")));
const outRoot = path.resolve(here, "../public/t");

rmSync(outRoot, { recursive: true, force: true });
for (const t of Object.values(templates)) {
  const src = path.join(pkgRoot, t.id);
  const dest = path.join(outRoot, t.id, `v${t.version}`);
  mkdirSync(dest, { recursive: true });
  for (const dir of t.publicDirs) cpSync(path.join(src, dir), path.join(dest, dir), { recursive: true });
  for (const file of t.publicFiles) cpSync(path.join(src, file), path.join(dest, file));
  // Versione "in un solo file" per l'invito offline (ZIP): i moduli ES non si caricano da file://.
  // import.meta.url diventa l'indirizzo dello script stesso (offline/bundle.js, accanto a effects/).
  await build({
    entryPoints: [path.join(src, t.runtime)],
    bundle: true,
    format: "iife",
    minify: true,
    target: "es2019",
    outfile: path.join(dest, "offline", "bundle.js"),
    define: { "import.meta.url": "document.currentScript.src" },
    logLevel: "warning",
  });
  console.log(`template ${t.id} v${t.version} → public/t/${t.id}/v${t.version}`);
}
