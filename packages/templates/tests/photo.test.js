import { expect, test } from 'vitest';
import { cropRules, cropStyle } from '../core/photo.js';
import { getTemplate, renderDocument, TRAVEL_ICONS } from '../index.js';

const page = (id, change) => {
  const template = getTemplate(id);
  const content = structuredClone(template.demo);
  change(Object.fromEntries(content.sections.map((s) => [s.type, s])));
  return renderDocument({ template, content, lang: 'it', assetBase: '/t/', mediaBase: (p) => p });
};

test('ritaglio: solo numeri entro i limiti, niente stile se la foto è centrata', () => {
  expect(cropRules(undefined)).toBe(null);
  expect(cropRules({ x: 50, y: 50, zoom: 1 })).toBe(null);
  expect(cropStyle({ x: 10, y: 80.123, zoom: 1.5 })).toBe('object-position:10% 80.12%;transform-origin:10% 80.12%;scale:1.5');
  expect(cropStyle({ x: 'url(x)', y: 900, zoom: 99 })).toBe('object-position:50% 100%;transform-origin:50% 100%;scale:3');
});

test.each(['madreperla', 'santorini', 'zagara'])('%s: il ritaglio arriva nell\'invito, non nel visore a schermo intero', (id) => {
  const crop = { x: 20, y: 30, zoom: 2 };
  const html = page(id, (s) => {
    s.story.photos[0].crop = crop;
    s.gallery.photos[0].crop = crop;
  });
  expect(html.match(/object-position:20% 30%/g)).toHaveLength(2);
  expect(html).not.toMatch(/lightbox__img[^>]*object-position/);
});

test.each(['madreperla', 'santorini', 'zagara'])('%s: "vedi tutte" apre dalla prima foto', (id) => {
  expect(page(id, () => {})).toMatch(/gal__(btn--more|all)[^>]*data-index="0"/);
});

test.each(['madreperla', 'santorini', 'zagara'])('%s: ogni icona è disegnata; senza icona resta il decoro e nessuna etichetta', (id) => {
  expect(Object.keys(getTemplate(id).icons).sort()).toEqual([...TRAVEL_ICONS].sort());
  const html = page(id, (s) => s.travel.items.forEach((i) => (i.icon = 'none')));
  expect(html).toContain('#i-none');
  expect(html).not.toContain('travel.none');
});
