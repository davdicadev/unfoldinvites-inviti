import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createValidator, templates, validatorFor } from '../index.js';
import { generateValidators } from '../tools/validators-code.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'generated', 'validators');

describe('validatori generati in anticipo (Cloudflare Workers)', () => {
  it('sono aggiornati rispetto agli schemi (altrimenti: npm run validators)', async () => {
    const fresh = await generateValidators();
    expect(readdirSync(dir).sort()).toEqual(Object.keys(fresh).sort());
    for (const [file, code] of Object.entries(fresh)) expect(readFileSync(path.join(dir, file), 'utf8'), file).toBe(code);
  });

  it('non generano codice a runtime', () => {
    for (const file of readdirSync(dir)) {
      const code = readFileSync(path.join(dir, file), 'utf8');
      expect(code, file).not.toMatch(/new Function|\beval\(|require\(/);
    }
  });

  for (const t of Object.values(templates)) {
    it(`${t.id}: stessi risultati della compilazione al volo`, () => {
      const live = createValidator(t.schema);
      const pre = validatorFor(t);
      expect(pre(t.demo)).toEqual(live(t.demo));
      expect(pre(t.demo).errors).toEqual([]);
      const broken = structuredClone(t.demo);
      broken.languages = ['xx'];
      broken.days[0].date = 'non è una data';
      broken.sections[0].enabled = 'sì';
      delete broken.couple;
      const a = pre(broken);
      expect(a).toEqual(live(broken));
      expect(a.errors.length).toBeGreaterThan(2);
      expect(a.missing.length).toBeGreaterThan(0);
    });
  }
});
