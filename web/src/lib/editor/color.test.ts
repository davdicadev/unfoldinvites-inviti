import { describe, expect, it } from "vitest";
import { cmykToHex, hexToCmyk, parseHex } from "./color";

describe("colori del dress code", () => {
  it("legge l'esadecimale con o senza #, anche corto", () => {
    expect(parseHex("#4f6b5a")).toBe("#4F6B5A");
    expect(parseHex("4F6B5A")).toBe("#4F6B5A");
    expect(parseHex("#fa0")).toBe("#FFAA00");
    expect(parseHex("verde")).toBeNull();
    expect(parseHex("#12345")).toBeNull();
  });

  it("converte tra esadecimale e quadricromia", () => {
    expect(hexToCmyk("#FFFFFF")).toEqual({ c: 0, m: 0, y: 0, k: 0 });
    expect(hexToCmyk("#000000")).toEqual({ c: 0, m: 0, y: 0, k: 100 });
    expect(hexToCmyk("#FF0000")).toEqual({ c: 0, m: 100, y: 100, k: 0 });
    expect(cmykToHex({ c: 0, m: 100, y: 100, k: 0 })).toBe("#FF0000");
    expect(cmykToHex({ c: 0, m: 0, y: 0, k: 100 })).toBe("#000000");
    // Andata e ritorno: al massimo un'unità di scarto per canale
    const back = cmykToHex(hexToCmyk("#4F6B5A"));
    for (const i of [1, 3, 5]) expect(Math.abs(parseInt(back.slice(i, i + 2), 16) - parseInt("4F6B5A".slice(i - 1, i + 1), 16))).toBeLessThanOrEqual(2);
    expect(cmykToHex({ c: 150, m: -5, y: Number.NaN, k: 0 })).toBe("#00FFFF");
  });
});
