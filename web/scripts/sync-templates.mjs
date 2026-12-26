// Copia i file dei template che servono al browser (CSS, JS, font, foto di esempio)
// in public/t/<id>/<impronta>/, da dove li caricano anteprima e pubblicazione.
//
// L'impronta (hash) dipende dal contenuto dei file: ogni modifica al template produce
// una cartella nuova, così gli inviti pubblicati dopo usano il codice nuovo e quelli già
// pubblicati restano com'erano (i file su R2 sono immutabili).
// Gira prima di dev e build. La cartella public/t non va nel repository.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { templates } from "@unfold/templates";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.dirname(fileURLToPath(import.meta.resolve("@unfold/templates")));
const outRoot = path.resolve(here, "../public/t");

function listFiles(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full, base) : [path.relative(base, full)];
  }).sort();
}

rmSync(outRoot, { recursive: true, force: true });
const manifest = {};
// Elenco dei file di ogni template: la pubblicazione li copia su R2 accanto all'invito.
const files = {};
for (const t of Object.values(templates)) {
  // Alcuni template condividono i file con un altro (es. il Save the Date di Madreperla).
  const src = path.join(pkgRoot, t.dir ?? t.id);
  const staging = path.join(outRoot, t.id, "_build");
  mkdirSync(staging, { recursive: true });
  for (const dir of t.publicDirs) cpSync(path.join(src, dir), path.join(staging, dir), { recursive: true });
  for (const file of t.publicFiles) cpSync(path.join(src, file), path.join(staging, file));
  // Runtime che importa file di altri template (es. Santorini usa la logica di Madreperla):
  // gli import fuori cartella non funzionerebbero da /t/<id>/, quindi diventa un solo modulo ES.
  if (t.bundle) {
    await build({
      entryPoints: [path.join(src, t.runtime)],
      bundle: true,
      format: "esm",
      minify: true,
      target: "es2020",
      outfile: path.join(staging, t.runtime),
      logLevel: "warning",
    });
  }
  // Versione "in un solo file" per l'invito offline (ZIP): i moduli ES non si caricano da file://.
  // import.meta.url diventa l'indirizzo dello script stesso (offline/bundle.js, accanto a effects/).
  await build({
    entryPoints: [path.join(src, t.runtime)],
    bundle: true,
    format: "iife",
    minify: true,
    target: "es2019",
    outfile: path.join(staging, "offline", "bundle.js"),
    define: { "import.meta.url": "document.currentScript.src" },
    logLevel: "warning",
  });

  const hash = createHash("sha256");
  for (const f of listFiles(staging)) hash.update(f).update(readFileSync(path.join(staging, f)));
  const id = `v${t.version}-${hash.digest("hex").slice(0, 10)}`;
  const dest = path.join(outRoot, t.id, id);
  cpSync(staging, dest, { recursive: true });
  rmSync(staging, { recursive: true, force: true });
  manifest[t.id] = id;
  files[t.id] = listFiles(dest);
  console.log(`template ${t.id} → public/t/${t.id}/${id}`);
}
writeFileSync(path.join(outRoot, "manifest.json"), JSON.stringify(manifest, null, 2));
writeFileSync(path.join(outRoot, "files.json"), JSON.stringify(files));
