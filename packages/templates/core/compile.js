// Compilazione al volo degli schemi con Ajv (genera codice con new Function).
// Va bene in Node e nei test; su Cloudflare Workers no: lì si usano i validatori
// generati in anticipo (generated/validators, tools/build-validators.mjs).

import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { validatorFromCompiled, validatorSchemas } from './schema.js';

export const AJV_OPTIONS = { allErrors: true, strict: false };

/** Crea il validatore di un template compilando lo schema adesso. */
export function createValidator(schema) {
  const ajv = new Ajv2020(AJV_OPTIONS);
  addFormats(ajv);
  const { root, sections } = validatorSchemas(schema);
  const compiled = { root: ajv.compile(root), sections: {} };
  for (const [type, s] of Object.entries(sections)) compiled.sections[type] = ajv.compile(s);
  return validatorFromCompiled(schema, compiled);
}
