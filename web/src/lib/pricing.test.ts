import { describe, expect, it } from "vitest";
import { formatPrice, PRICES } from "./pricing";

describe("prezzi", () => {
  it("Essential e Complete come da CLAUDE.md", () => {
    expect(PRICES.invitation).toEqual({ essential: 59, complete: 119 });
  });
  it("formato per lingua", () => {
    expect(formatPrice(119, "it").replace(/\s/g, " ")).toBe("119 €");
    expect(formatPrice(59, "en")).toBe("€59");
  });
});
