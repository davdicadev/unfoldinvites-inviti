import { expect, test } from "vitest";
import { panCrop } from "./crop";

const frame = { w: 100, h: 100 };
test("una foto larga si sposta solo in orizzontale, entro i bordi", () => {
  const photo = { w: 200, h: 100 };
  expect(panCrop({ x: 50, y: 50, zoom: 1 }, 25, 40, frame, photo)).toEqual({ x: 25, y: 50, zoom: 1 });
  expect(panCrop({ x: 50, y: 50, zoom: 1 }, -500, 0, frame, photo).x).toBe(100);
});
test("ingrandita, si sposta anche in verticale", () => {
  expect(panCrop({ x: 50, y: 50, zoom: 2 }, 0, 50, frame, { w: 100, h: 100 })).toEqual({ x: 50, y: 0, zoom: 2 });
});
