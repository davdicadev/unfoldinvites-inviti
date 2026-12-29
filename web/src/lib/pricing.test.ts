import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import it_ from "../../messages/it.json";
import { COMPLETE_ONLY, formatPrice, PLAN_FEATURES, PRICES, UPGRADE_PRICE } from "./pricing";

describe("prezzi", () => {
  it("Essential e Complete come da CLAUDE.md", () => {
    expect(PRICES.invitation).toEqual({ essential: 59, complete: 119 });
    expect([PRICES.save_the_date, PRICES.save_the_date_popup, UPGRADE_PRICE]).toEqual([39, 39, 60]);
  });
  it("ogni voce dei piani ha nome e valori in italiano e in inglese", () => {
    for (const messages of [it_, en]) {
      const plans = messages.plans as Record<string, { label: string; essential?: string; complete?: string }>;
      for (const f of PLAN_FEATURES) {
        expect(plans[f.key]?.label, f.key).toBeTruthy();
        for (const tier of ["essential", "complete"] as const) if (f[tier] === "text") expect(plans[f.key][tier], f.key).toBeTruthy();
      }
    }
    expect(COMPLETE_ONLY.map((f) => f.key)).toEqual(expect.arrayContaining(["rsvpFull", "saveTheDate", "popup"]));
    expect(COMPLETE_ONLY.map((f) => f.key)).not.toContain("rsvp");
  });
  it("formato per lingua", () => {
    expect(formatPrice(119, "it").replace(/\s/g, " ")).toBe("119 €");
    expect(formatPrice(59, "en")).toBe("€59");
  });
});
