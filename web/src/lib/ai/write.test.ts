import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const { fit } = await import("./write");

describe("fit", () => {
  it("accorcia senza spezzare le parole", () => {
    expect(fit("Elegante, senza cravatta", 22)).toBe("Elegante, senza");
    expect(fit("Breve", 22)).toBe("Breve");
    expect(fit("Supercalifragilistichespiralidoso", 10)).toBe("Supercalif");
  });
});
