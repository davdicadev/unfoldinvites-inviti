// Genera in anticipo il codice dei validatori Ajv (uno per template) in generated/validators.
// Su Cloudflare Workers non si può generare codice a runtime (new Function), quindi l'app usa
// questi file. Rilanciare dopo ogni modifica a uno schema: npm run validators
// (un test controlla che i file generati siano aggiornati).
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateValidators } from './validators-code.mjs';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'generated', 'validators');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const [file, code] of Object.entries(await generateValidators())) writeFileSync(path.join(out, file), code);
console.log(`validatori generati in ${path.relative(process.cwd(), out)}`);
