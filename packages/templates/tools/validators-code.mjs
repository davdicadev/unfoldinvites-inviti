// Codice dei validatori generati (usato da build-validators.mjs e dal test che li controlla).
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import standaloneCode from 'ajv/dist/standalone/index.js';
import { _ } from 'ajv/dist/compile/codegen/index.js';
import { AJV_OPTIONS } from '../core/compile.js';
import { validatorSchemas } from '../core/schema.js';
import { templates } from '../registry.js';

const HEADER = '// File generato da tools/build-validators.mjs: non modificarlo a mano.\n';
const ident = (s) => s.replace(/[^a-zA-Z0-9]/g, '_');

/**
 * Il codice "standalone" di Ajv usa require("modulo").proprietà: lo trasformiamo in import ESM.
 * Node e i bundler (Next.js, OpenNext) presentano un modulo CommonJS in modi diversi:
 * __cjs prende la proprietà dove c'è, così il file funziona ovunque.
 */
function toEsm(code) {
  const mods = [];
  const body = code.replace(/^"use strict";/, '').replace(/require\("([^"]+)"\)\.(\w+)/g, (_m, spec, prop) => {
    let i = mods.indexOf(spec);
    if (i < 0) i = mods.push(spec) - 1;
    return `__cjs(__m${i}, ${JSON.stringify(prop)})`;
  });
  if (/require\(/.test(body)) throw new Error('require() senza proprietà nel codice generato');
  const imports = mods.map((m, i) => `import * as __m${i} from ${JSON.stringify(`${m}.js`)};`).join('\n');
  const helper = 'const __cjs = (ns, k) => { const v = ns[k]; if (v && typeof v === "object" && k === "default" && "default" in v) return v.default; return v !== undefined ? v : ns.default?.[k]; };';
  return `${HEADER}/* eslint-disable */\n${imports}\n${helper}\n${body}\n`;
}

/** @returns {Promise<Record<string, string>>} nome del file → codice */
export async function generateValidators() {
  const files = {};
  const entries = [];
  for (const t of Object.values(templates)) {
    const ajv = new Ajv2020({ ...AJV_OPTIONS, code: { source: true, esm: true, formats: _`require("ajv-formats/dist/formats").fullFormats` } });
    addFormats(ajv);
    const { root, sections } = validatorSchemas(t.schema);
    ajv.addSchema(root);
    const exportsMap = { root: root.$id };
    for (const [type, s] of Object.entries(sections)) {
      ajv.addSchema(s);
      exportsMap[`section_${ident(type)}`] = s.$id;
    }
    const file = `${t.id}.js`;
    files[file] = toEsm(standaloneCode(ajv, exportsMap));
    entries.push({ t, file, types: Object.keys(sections) });
  }
  const imports = entries.map(({ t, file }) => `import * as ${ident(t.id)} from './${file}';`).join('\n');
  const map = entries
    .map(({ t, types }) => `  ${JSON.stringify(t.id)}: { root: ${ident(t.id)}.root, sections: { ${types.map((ty) => `${JSON.stringify(ty)}: ${ident(t.id)}.section_${ident(ty)}`).join(', ')} } },`)
    .join('\n');
  files['index.js'] = `${HEADER}import { validatorFromCompiled } from '../../core/schema.js';
${imports}

const compiled = {
${map}
};
const cache = new Map();

/** Validatore di un template, con il codice generato in anticipo (funziona anche su Cloudflare Workers). */
export function validatorFor(template) {
  let v = cache.get(template.id);
  if (!v) {
    const c = compiled[template.id];
    if (!c) throw new Error(\`Validatori del template \${template.id} mancanti: npm run validators -w packages/templates\`);
    v = validatorFromCompiled(template.schema, c);
    cache.set(template.id, v);
  }
  return v;
}
`;
  return files;
}
