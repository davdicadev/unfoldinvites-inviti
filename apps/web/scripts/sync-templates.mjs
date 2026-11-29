// Copia i file dei template che servono al browser (CSS, JS, font, foto di
// esempio) in public/t/<id>/v<versione>/, da dove li carica l'anteprima.
// Gira prima di dev e build. La cartella public/t non va nel repository.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
  console.log(`template ${t.id} v${t.version} → public/t/${t.id}/v${t.version}`);
}
