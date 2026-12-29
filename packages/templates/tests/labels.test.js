import { expect, test } from 'vitest';
import { localizeSchema, sectionCatalog, templates, untranslatedLabels } from '../index.js';

test.each(Object.values(templates).map((t) => [t.id, t]))('%s: ogni etichetta dell\'editor ha il suo inglese', (_, t) => {
  expect(untranslatedLabels(t.schema)).toEqual([]);
  expect(localizeSchema(t.schema, 'it')).toBe(t.schema);
});

test('il catalogo delle sezioni segue la lingua dell\'interfaccia', () => {
  const names = sectionCatalog(localizeSchema(templates.madreperla.schema, 'en')).map((s) => s.label);
  expect(names).toContain('Scratch and reveal');
  expect(names).not.toContain('Gratta e scopri');
});
