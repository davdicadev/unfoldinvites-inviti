import { expect, test } from 'vitest';
import { getTemplate, renderDocument } from '../index.js';

const page = (id, tier) => {
  const template = getTemplate(id);
  return renderDocument({ template, content: { ...structuredClone(template.demo), tier }, lang: 'it', assetBase: '/t/' }).split('id="unfold-data"')[0];
};

test.each(['madreperla', 'santorini', 'zagara'])('%s: Essential chiede solo nome, presenza e persone', (id) => {
  const html = page(id, 'essential');
  expect(html).toContain('Ci sarò');
  expect(html).toContain('Non ci sarò');
  expect(html).toContain('data-counter="people"');
  expect(html).toContain('In quanti sarete');
  expect(html.match(/name="day-/g)).toHaveLength(2); // un sì e un no, anche se i giorni fossero di più
  for (const x of ['name="allergies"', 'name="notes"', 'data-counter="children"', 'data-counter="vegetarians"', 'data-counter="companions"']) expect(html).not.toContain(x);
});

test.each(['madreperla', 'santorini', 'zagara'])('%s: Complete resta com\'era', (id) => {
  const html = page(id, 'complete');
  expect(html).not.toContain('data-counter="people"');
  for (const x of ['name="allergies"', 'name="notes"', 'data-counter="children"', 'data-counter="vegetarians"', 'data-counter="companions"']) expect(html).toContain(x);
});
