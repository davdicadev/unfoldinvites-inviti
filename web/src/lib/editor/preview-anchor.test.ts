import { describe, expect, it } from "vitest";
import { previewAnchor } from "./preview-anchor";

describe("previewAnchor", () => {
  const sections = [
    { type: "cover" },
    { type: "schedule", day: "d1" },
    { type: "gallery", enabled: false },
    { type: "schedule", day: "d2" },
    { type: "free", id: "regali" },
  ];

  it("usa il tipo, numerato dalla seconda sezione dello stesso tipo", () => {
    expect(previewAnchor(sections, 0)).toBe("cover");
    expect(previewAnchor(sections, 1)).toBe("schedule");
    expect(previewAnchor(sections, 3)).toBe("schedule-2");
  });

  it("usa l'id salvato quando c'è", () => {
    expect(previewAnchor(sections, 4)).toBe("regali");
  });

  it("restituisce null per le sezioni che l'invito non mostra", () => {
    expect(previewAnchor(sections, 2)).toBeNull();
    expect(previewAnchor(sections, 0, (t) => t === "cover")).toBeNull();
    expect(previewAnchor(sections, 9)).toBeNull();
  });

  it("non conta le sezioni nascoste dello stesso tipo", () => {
    const s = [{ type: "free", enabled: false }, { type: "free" }];
    expect(previewAnchor(s, 1)).toBe("free");
  });
});
